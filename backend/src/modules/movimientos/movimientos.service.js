// Reglas de entradas y salidas (spec 007): RF-MOV-01..17, RN-13, RN-15, RN-16. Cada operación es una
// transacción con bloqueo de filas, usa el reloj del servidor y deja su bitácora.
const { withTransaction } = require('../../config/database');
const repositorio = require('./movimientos.repository');
const vehiculos = require('../vehiculos/vehiculos.repository');
const parqueaderos = require('../../models/parqueadero.model');
const puertas = require('../../models/puerta-acceso.model');
const celdasRepositorio = require('../../models/celda.model');
const celdas = require('../../services/celdas.service');
const restricciones = require('../restricciones/restricciones.service');
const reservas = require('../reservas/reservas.service');
const lecturas = require('../lecturas/lecturas.service');
const alertas = require('../alertas/alertas.service');
const reloj = require('../../utils/reloj');
const { AppError, errores } = require('../../utils/errores');
const { registrarBitacora } = require('../../models/bitacora.model');
const { siguienteConsecutivo } = require('../../models/consecutivo.model');
const { aLimites, meta } = require('../../utils/paginacion');
const { anioActualBogota } = require('../../utils/fechas');
const { ROL_ADMINISTRADOR } = require('../../utils/constantes');
const { placaValida, mensajeFormato } = require('../vehiculos/vehiculos.reglas');
const { minutosEstadia, masDe24h, puedeAnularOperador, mensajePicoPlaca } = require('./movimientos.reglas');

// Carga diferida: liquidaciones usa reglas de movimientos (evita un ciclo de require).
const liquidaciones = () => require('../liquidaciones/liquidaciones.service');

const SIN_REGISTRAR = 'Sin registrar';
const NO_ABIERTO = () => new AppError(404, 'MOVIMIENTO_NO_ABIERTO', 'El vehículo no tiene una entrada registrada');

const bitacora = (conexion, actor, accion, entidad, idRegistro, nuevo) =>
  registrarBitacora(conexion, { idUsuario: actor.idUsuario, accion, entidad, idRegistro, anterior: null, nuevo, ip: actor.ip });

/** Movimiento para la API: minutos transcurridos (abiertos, con el reloj) y marca de más de 24 h. */
function publico(movimiento, ahora = reloj.ahora()) {
  if (!movimiento) return movimiento;
  const { _entrada, ...resto } = movimiento;
  const minutos = resto.estado === 'abierto' ? minutosEstadia(_entrada, ahora) : (resto.minutosEstadia ?? 0);
  return { ...resto, minutosTranscurridos: minutos, masDe24h: resto.estado === 'abierto' && masDe24h(minutos) };
}

/** Puerta activa del uso pedido (entrada | salida, o mixta) de un parqueadero activo; si no → 409. */
async function puertaPara(uso, idPuerta, conexion) {
  const puerta = await puertas.obtenerPuerta(idPuerta, { conexion });
  if (!puerta) throw errores.validacion([{ campo: 'idPuerta', mensaje: 'La puerta no existe.' }]);
  const parqueadero = await parqueaderos.obtenerPorId(puerta.idParqueadero, { conexion });
  if (puerta.estado !== 'activo' || ![uso, 'mixta'].includes(puerta.tipo) || parqueadero?.estado !== 'activo') {
    throw errores.conflicto(`La puerta «${puerta.nombre}» no está habilitada para ${uso === 'entrada' ? 'entradas' : 'salidas'}.`, 'PUERTA_NO_VALIDA');
  }
  return puerta;
}

/** Celda elegida por el operador: del parqueadero de la puerta, del tipo y disponible (RF-MOV-04). */
async function celdaElegida(idCelda, { idParqueadero, tipo }, conexion) {
  const celda = await celdasRepositorio.obtenerPorId(idCelda, { conexion, bloquear: true });
  if (!celda || celda.idParqueadero !== idParqueadero) {
    throw errores.validacion([{ campo: 'idCelda', mensaje: 'La celda no pertenece al parqueadero de la puerta.' }]);
  }
  if (celda.tipoVehiculo !== tipo) {
    throw errores.validacion([{ campo: 'idCelda', mensaje: `La celda ${celda.codigo} es para ${celda.tipoVehiculo}.` }]);
  }
  if (celda.estado !== 'disponible') throw errores.conflicto(`La celda ${celda.codigo} no está disponible.`, 'CELDA_NO_DISPONIBLE');
  return celda.idCelda;
}

// ---------------------------------------------------------------- HU-31, HU-32
/** RF-MOV-01..06 (research R-03): entrada en una transacción; el rechazo por pico y placa se guarda aparte (R-04). */
async function registrarEntrada(datos, actor) {
  const ahora = reloj.ahora();
  const { placa } = datos;
  let rechazo = null;
  let idMovimiento;
  let reserva = null;
  let ocupacion = null;
  try {
    idMovimiento = await withTransaction(async (conexion) => {
      const puerta = await puertaPara('entrada', datos.idPuerta, conexion);
      // Spec 014 (RF-MON-02, RF-MON-03): la lectura de placa de esta puerta que el operador usa.
      const lectura = datos.idLectura
        ? await lecturas.paraMovimiento(conexion, { idLectura: datos.idLectura, idPuerta: puerta.idPuerta, placa, confirmar: datos.confirmarLectura })
        : null;

      let vehiculo = await vehiculos.obtenerPorPlaca(placa, { conexion, bloquear: true });
      if (!vehiculo && !datos.tipo) {
        throw errores.validacion([{ campo: 'tipo', mensaje: 'Indique el tipo del vehículo: la placa no está registrada.' }]);
      }
      if (vehiculo && datos.tipo && datos.tipo !== vehiculo.tipo) {
        throw errores.validacion([{ campo: 'tipo', mensaje: `La placa ${placa} está registrada como ${vehiculo.tipo}.` }]);
      }
      const tipo = vehiculo?.tipo ?? datos.tipo;
      if (!placaValida(placa, tipo)) throw errores.validacion([{ campo: 'placa', mensaje: mensajeFormato(tipo) }]);

      // RF-MOV-03 / RN-15: un vehículo dentro no está entrando (se revisa antes del pico y placa).
      if (vehiculo) {
        const abierto = await repositorio.abiertoDeVehiculo(vehiculo.idVehiculo, { conexion });
        if (abierto) throw errores.conflicto(`El vehículo ya se encuentra dentro (celda ${abierto.celda.codigo})`, 'VEHICULO_DENTRO');
      }

      // RF-MOV-02 / RN-13.
      const evaluacion = await restricciones.evaluar({ placa, tipo, fechaHora: ahora }, { conexion });
      if (evaluacion.restringido) {
        rechazo = { placa, tipo, idVehiculo: vehiculo?.idVehiculo, idPuerta: puerta.idPuerta, fecha: ahora, motivo: evaluacion.motivo, idOperador: actor.idUsuario };
        const error = errores.conflicto(mensajePicoPlaca(placa, evaluacion.restriccion), 'PICO_Y_PLACA');
        error.details = [{ campo: 'placa', mensaje: evaluacion.motivo }];
        throw error;
      }

      // Spec 012 (RF-RES-07): reserva confirmada del vehículo en su franja, en este parqueadero.
      if (vehiculo) reserva = await reservas.paraEntrada(conexion, { idVehiculo: vehiculo.idVehiculo, idParqueadero: puerta.idParqueadero, ahora });

      // RF-MOV-05: placa nueva → vehículo ocasional (sin propietario).
      if (!vehiculo) {
        const nuevo = {
          placa,
          tipo,
          color: datos.color ?? SIN_REGISTRAR,
          marca: datos.marca ?? SIN_REGISTRAR,
          modelo: datos.modelo ?? anioActualBogota(ahora),
        };
        const idVehiculo = await vehiculos.insertar(nuevo, { conexion });
        await bitacora(conexion, actor, 'crear', 'vehiculo', idVehiculo, { ...nuevo, ocasional: true });
        vehiculo = { idVehiculo, tipo };
      }

      // RF-MOV-04: la celda elegida o la disponible de menor código; con reserva (RF-RES-07), la reservada si
      // está libre o reservada (si no, la sugerida).
      const reservadaLibre = reserva && ['disponible', 'reservada'].includes(reserva._estadoCelda);
      let idCelda;
      if (reservadaLibre) idCelda = reserva.celda.idCelda;
      else if (datos.idCelda && !reserva) idCelda = await celdaElegida(datos.idCelda, { idParqueadero: puerta.idParqueadero, tipo }, conexion);
      else idCelda = await celdas.sugerir(conexion, { idParqueadero: puerta.idParqueadero, tipoVehiculo: tipo });
      if (!idCelda) throw errores.conflicto(`Sin celdas disponibles para ${tipo}`, 'SIN_CELDAS');
      await celdas.ocupar(conexion, { idCelda, idVehiculo: vehiculo.idVehiculo, tipoVehiculo: tipo });

      const id = await repositorio.insertar(
        { idVehiculo: vehiculo.idVehiculo, idCelda, idPuerta: puerta.idPuerta, entrada: ahora, idOperador: actor.idUsuario },
        { conexion }
      );
      // RF-MOV-06: el consecutivo se toma en la misma transacción (sin huecos si la entrada falla).
      const codigo = await siguienteConsecutivo(conexion, 'ticket');
      await repositorio.insertarTicket(id, codigo, ahora, { conexion });
      await bitacora(conexion, actor, 'registrar_entrada', 'movimiento', id, { placa, idCelda, idPuerta: puerta.idPuerta, ticket: codigo, reserva: reserva?.codigo });
      if (reserva) await reservas.cumplir(conexion, reserva, id, actor);
      if (lectura) await lecturas.confirmar(conexion, lectura, id);
      ocupacion = { idParqueadero: puerta.idParqueadero, tipo };
      return id;
    });
  } catch (error) {
    if (rechazo) {
      await repositorio.insertarRechazo(rechazo);
      // Spec 014 (RF-MON-04): alerta al Administrador por cada rechazo de pico y placa.
      await withTransaction((conexion) =>
        alertas.crear(conexion, { tipo: 'pico_y_placa', mensaje: `Entrada rechazada por pico y placa: ${placa} (${rechazo.motivo})`, referencia: `rechazo:${placa}` })
      );
    }
    if (error.code === 'ER_DUP_ENTRY') {
      // Carrera: otra entrada de la misma placa ganó (uq_movimiento_abierto o uq_vehiculo_placa).
      throw errores.conflicto('El vehículo ya se encuentra dentro', 'VEHICULO_DENTRO');
    }
    throw error;
  }
  // Spec 014 (RF-MON-04): ocupación del tipo mayor al 90 % (después del commit; si falla, la entrada queda igual).
  await alertas.revisarOcupacion(ocupacion).catch(() => {});
  const movimiento = publico(await repositorio.obtenerPorId(idMovimiento), ahora);
  // Spec 012: la reserva cumplida con esta entrada (aviso en la caseta).
  return { ...movimiento, reserva: reserva ? { idReserva: reserva.idReserva, codigo: reserva.codigo } : null };
}

// ---------------------------------------------------------------- HU-33
/** RF-MOV-09..12 (research R-06). */
async function registrarSalida(id, { idPuerta, ticketExtraviado, idLectura, confirmarLectura }, actor) {
  const ahora = reloj.ahora();
  await withTransaction(async (conexion) => {
    const movimiento = await repositorio.obtenerPorId(id, { conexion, bloquear: true });
    if (!movimiento || movimiento.estado !== 'abierto') throw NO_ABIERTO();
    const puerta = await puertaPara('salida', idPuerta, conexion);
    if (puerta.idParqueadero !== movimiento.parqueadero.idParqueadero) {
      throw errores.conflicto(`La puerta «${puerta.nombre}» es de otro parqueadero.`, 'PUERTA_NO_VALIDA');
    }
    // Spec 014: la lectura de placa de la puerta de salida (debe ser del vehículo o estar confirmada).
    const lectura = idLectura
      ? await lecturas.paraMovimiento(conexion, { idLectura, idPuerta: puerta.idPuerta, placa: movimiento.vehiculo.placa, confirmar: confirmarLectura })
      : null;
    const minutos = minutosEstadia(movimiento._entrada, ahora);
    await repositorio.cerrar(id, { idPuerta, salida: ahora, minutos, idOperador: actor.idUsuario, ticketExtraviado }, { conexion });
    await celdas.liberar(conexion, movimiento.celda.idCelda);
    await bitacora(conexion, actor, 'registrar_salida', 'movimiento', id, { idPuerta, minutosEstadia: minutos, ticketExtraviado });
    if (lectura) await lecturas.confirmar(conexion, lectura, id);
  });
  // Spec 009: la salida devuelve la liquidación (RF-MOV-11, RF-FAC-01). Si no hay tarifa vigente, la salida
  // queda registrada igual y la liquidación queda pendiente (con alerta al Administrador).
  const movimiento = publico(await repositorio.obtenerPorId(id), ahora);
  try {
    return { ...movimiento, liquidacion: await liquidaciones().liquidar(id, actor) };
  } catch (error) {
    if (error.code !== 'SIN_TARIFA') throw error;
    return { ...movimiento, liquidacion: null, liquidacionError: { code: error.code, message: error.message } };
  }
}

// ---------------------------------------------------------------- HU-34
/** RF-MOV-13, RF-MOV-14 (research R-07). */
async function listar(filtros) {
  const ahora = reloj.ahora();
  const { filas, total } = await repositorio.listar({ ...filtros, ...aLimites(filtros) });
  return { data: filas.map((m) => publico(m, ahora)), meta: meta(filtros, total) };
}

// ---------------------------------------------------------------- HU-35
/** RF-MOV-15..17 (research R-08): solo abiertos; el Operador, dentro de los 15 minutos. */
async function anular(id, { motivo }, actor) {
  const ahora = reloj.ahora();
  await withTransaction(async (conexion) => {
    const movimiento = await repositorio.obtenerPorId(id, { conexion, bloquear: true });
    if (!movimiento) throw errores.noEncontrado('Movimiento no encontrado.', 'MOVIMIENTO_NO_ENCONTRADO');
    if (movimiento.estado !== 'abierto') {
      throw errores.conflicto(`El movimiento está ${movimiento.estado} y no se puede anular.`, 'MOVIMIENTO_NO_ANULABLE');
    }
    if (actor.rol !== ROL_ADMINISTRADOR && !puedeAnularOperador(movimiento._entrada, ahora)) {
      throw new AppError(403, 'SOLO_ADMIN_ANULA', 'Solo el Administrador puede anular esta entrada (pasaron más de 15 minutos).');
    }
    await repositorio.anular(id, { motivo, idUsuario: actor.idUsuario, fecha: ahora }, { conexion });
    await celdas.liberar(conexion, movimiento.celda.idCelda);
    await bitacora(conexion, actor, 'anular', 'movimiento', id, { motivo });
  });
  return publico(await repositorio.obtenerPorId(id), ahora);
}

module.exports = { registrarEntrada, registrarSalida, listar, anular, publico };
