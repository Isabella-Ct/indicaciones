// Lecturas de placa del servicio de reconocimiento (spec 014): RF-MON-01..03, RN-29. Una lectura con confianza menor
// al umbral es dudosa (alerta «lectura_dudosa») y, para usarla en un movimiento, el operador debe corregir la placa o
// confirmarla; la que se usa queda confirmada con su movimiento en la misma transacción (research R-03).
const { withTransaction } = require('../../config/database');
const env = require('../../config/env');
const repositorio = require('./lecturas.repository');
const parqueaderos = require('../parqueaderos/parqueaderos.repository');
const alertas = require('../alertas/alertas.service');
const reloj = require('../../utils/reloj');
const { errores } = require('../../utils/errores');
const { registrarBitacora } = require('../../models/bitacora.model');
const { aLimites, meta } = require('../../utils/paginacion');
const { aIsoBogota } = require('../../utils/fechas');

const NO_ENCONTRADA = () => errores.noEncontrado('Lectura no encontrada.', 'LECTURA_NO_ENCONTRADA');
const NO_PENDIENTE = (estado) => errores.conflicto(`La lectura ya está ${estado}.`, 'LECTURA_NO_PENDIENTE');

/** RN-29: dudosa si la confianza es menor al umbral configurado. */
const esDudosa = (lectura) => lectura.confianza < env.LECTURA_UMBRAL_CONFIANZA;

const publica = (l) => l && { ...l, dudosa: esDudosa(l), fechaHora: aIsoBogota(l.fechaHora) };

// ---------------------------------------------------------------- HU-59
/** RF-MON-01: guarda la lectura pendiente; si es dudosa, alerta al Administrador (RF-MON-04). */
async function recibir({ placa, confianza, idPuerta, fechaHora, imagenUrl }) {
  const id = await withTransaction(async (conexion) => {
    const puerta = await parqueaderos.obtenerPuerta(idPuerta, { conexion });
    if (!puerta || puerta.estado !== 'activo') throw errores.validacion([{ campo: 'idPuerta', mensaje: 'La puerta no existe o está inactiva.' }]);
    const idLectura = await repositorio.insertar({ placa, confianza, idPuerta, fechaHora: fechaHora ?? reloj.ahora(), imagenUrl: imagenUrl ?? null }, { conexion });
    if (confianza < env.LECTURA_UMBRAL_CONFIANZA) {
      await alertas.crear(conexion, {
        tipo: 'lectura_dudosa',
        mensaje: `Lectura dudosa de ${placa} (${confianza} %) en ${puerta.nombre}`,
        referencia: `lectura:${idLectura}`,
        unica: 'siempre',
      });
    }
    return idLectura;
  });
  return publica(await repositorio.obtenerPorId(id));
}

/** RF-MON-02: lecturas por puerta y estado. */
async function listar(filtros) {
  const { filas, total } = await repositorio.listar({ idPuerta: filtros.puerta, estado: filtros.estado, ...aLimites(filtros) });
  return { data: filas.map(publica), meta: meta(filtros, total) };
}

/** [Propuesta]: descarta una lectura errónea (solo pendientes). */
async function descartar(id, actor) {
  await withTransaction(async (conexion) => {
    const lectura = await repositorio.obtenerPorId(id, { conexion, bloquear: true });
    if (!lectura) throw NO_ENCONTRADA();
    if (lectura.estado !== 'pendiente') throw NO_PENDIENTE(lectura.estado);
    await repositorio.cambiarEstado(id, 'descartada', { conexion });
    await registrarBitacora(conexion, { idUsuario: actor.idUsuario, accion: 'descartar', entidad: 'lectura_placa', idRegistro: id, anterior: { estado: 'pendiente' }, nuevo: { estado: 'descartada' }, ip: actor.ip });
  });
  return publica(await repositorio.obtenerPorId(id));
}

/**
 * RF-MON-02, RF-MON-03: dentro de la transacción del movimiento, valida la lectura que se usa: pendiente, de la misma
 * puerta y, si es dudosa y la placa no se corrigió, confirmada por el operador.
 */
async function paraMovimiento(conexion, { idLectura, idPuerta, placa, confirmar }) {
  const lectura = await repositorio.obtenerPorId(idLectura, { conexion, bloquear: true });
  if (!lectura) throw errores.validacion([{ campo: 'idLectura', mensaje: 'La lectura no existe.' }]);
  if (lectura.estado !== 'pendiente') throw NO_PENDIENTE(lectura.estado);
  if (lectura.puerta.idPuerta !== idPuerta) throw errores.validacion([{ campo: 'idLectura', mensaje: 'La lectura es de otra puerta.' }]);
  if (esDudosa(lectura) && placa === lectura.placa && !confirmar) {
    throw errores.conflicto(`La lectura de ${lectura.placa} es dudosa (${lectura.confianza} %): corrija la placa o confírmela.`, 'LECTURA_POR_CONFIRMAR');
  }
  return lectura;
}

/** La lectura queda confirmada con el movimiento que la usó. */
async function confirmar(conexion, lectura, idMovimiento) {
  await repositorio.cambiarEstado(lectura.idLectura, 'confirmada', { conexion, idMovimiento });
}

module.exports = { recibir, listar, descartar, paraMovimiento, confirmar };
