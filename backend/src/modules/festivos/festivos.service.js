// Festivos para el pico y placa (spec 016): sincronización desde la API externa Nager.Date (HU-67), consulta del
// festivo de una fecha para el pico y placa (HU-68) y administración (HU-69). La API se consulta fuera de la
// transacción; con una respuesta válida, los cambios se guardan en una sola (research R-04). Los fallos de la API no
// cambian nada y quedan en la bitácora.
const { withTransaction } = require('../../config/database');
const repositorio = require('./festivos.repository');
const nager = require('../../services/festivos-externos.service');
const reloj = require('../../utils/reloj');
const { errores } = require('../../utils/errores');
const { registrarBitacora } = require('../../models/bitacora.model');
const { aLimites, meta } = require('../../utils/paginacion');
const { enBogota, nombreDia } = require('../../utils/fechas');
const { nacionales, accionAlSincronizar } = require('./festivos.reglas');

const NO_ENCONTRADO = () => errores.noEncontrado('Festivo no encontrado.', 'FESTIVO_NO_ENCONTRADO');

const bitacora = (conexion, actor, accion, idRegistro, nuevo, anterior = null) =>
  registrarBitacora(conexion, { idUsuario: actor?.idUsuario ?? null, accion, entidad: 'festivo', idRegistro, anterior, nuevo, ip: actor?.ip });

/** Festivo para la API con el nombre del día de la semana. */
const publico = (f) => f && { ...f, diaSemana: nombreDia(enBogota(new Date(`${f.fecha}T12:00:00-05:00`)).diaSemana) };

// ---------------------------------------------------------------- HU-67
/** Festivos nacionales del año según Nager.Date (lanza 502/503/504). */
async function consultarNager(anio) {
  const validos = nacionales(await nager.festivosDeColombia(anio), anio);
  if (!validos) throw nager.invalida();
  return validos;
}

/**
 * Sincroniza el año: agrega los que faltan y actualiza el nombre de los de Nager.Date; no toca los manuales ni el estado.
 * @returns {Promise<{ anio: number, recibidos: number, agregados: number, actualizados: number, sinCambios: number }>}
 */
async function sincronizar({ anio }, actor = null) {
  let recibidos;
  try {
    recibidos = await consultarNager(anio);
  } catch (error) {
    // El fallo de la API externa queda registrado; los festivos guardados no cambian.
    await withTransaction((conexion) => bitacora(conexion, actor, 'fallo_sincronizacion', 0, { anio, code: error.code, status: error.status }));
    throw error;
  }
  return withTransaction(async (conexion) => {
    const guardados = new Map((await repositorio.delAnio(anio, { conexion, bloquear: true })).map((f) => [f.fecha, f]));
    const cuenta = { anio, recibidos: recibidos.length, agregados: 0, actualizados: 0, sinCambios: 0 };
    for (const r of recibidos) {
      const guardado = guardados.get(r.fecha) ?? null;
      const accion = accionAlSincronizar(guardado, r);
      if (accion === 'agregar') {
        await repositorio.insertar({ ...r, fuente: 'nager' }, { conexion });
        cuenta.agregados += 1;
      } else if (accion === 'actualizar') {
        await repositorio.cambiarNombre(guardado.idFestivo, r.nombre, { conexion });
        cuenta.actualizados += 1;
      } else {
        cuenta.sinCambios += 1;
      }
    }
    await bitacora(conexion, actor, 'sincronizar', 0, cuenta);
    return cuenta;
  });
}

/** Sincronización automática (programador): si el año no tiene festivos de Nager.Date. Devuelve el resultado o null. */
async function asegurarAnio(anio) {
  if (await repositorio.hayDeNager(anio)) return null;
  return sincronizar({ anio });
}

/** Años que el programador debe asegurar: el actual y, desde diciembre, el siguiente. */
function aniosPorAsegurar(ahora = reloj.ahora()) {
  const { fecha } = enBogota(ahora);
  const anio = Number(fecha.slice(0, 4));
  return fecha.slice(5, 7) === '12' ? [anio, anio + 1] : [anio];
}

// ---------------------------------------------------------------- HU-68
/** RN-13 (R-05): el festivo activo de la fecha 'AAAA-MM-DD' de Bogotá, o null. */
const activoEn = (fecha, opciones) => repositorio.activoEn(fecha, opciones);

// ---------------------------------------------------------------- HU-69
async function listar(filtros) {
  const anio = filtros.anio ?? Number(enBogota(reloj.ahora()).fecha.slice(0, 4));
  const { filas, total } = await repositorio.listar({ anio, ...aLimites(filtros) });
  return { data: filas.map(publico), meta: { ...meta(filtros, total), anio } };
}

/** Día sin pico y placa agregado por el Administrador (fecha única → 409). */
async function crear({ fecha, nombre }, actor) {
  let id;
  try {
    id = await withTransaction(async (conexion) => {
      const idFestivo = await repositorio.insertar({ fecha, nombre, fuente: 'manual' }, { conexion });
      await bitacora(conexion, actor, 'crear', idFestivo, { fecha, nombre, fuente: 'manual' });
      return idFestivo;
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw errores.conflicto(`Ya hay un festivo el ${fecha.split('-').reverse().join('/')}.`, 'FESTIVO_DUPLICADO');
    throw error;
  }
  return publico(await repositorio.obtenerPorId(id));
}

/** Desactivado, ese día vuelve a aplicar el pico y placa. */
async function cambiarEstado(id, { estado }, actor) {
  await withTransaction(async (conexion) => {
    const actual = await repositorio.obtenerPorId(id, { conexion, bloquear: true });
    if (!actual) throw NO_ENCONTRADO();
    if (actual.estado === estado) return;
    await repositorio.cambiarEstado(id, estado, { conexion });
    await bitacora(conexion, actor, 'cambiar_estado', id, { estado }, { estado: actual.estado });
  });
  return publico(await repositorio.obtenerPorId(id));
}

module.exports = { sincronizar, asegurarAnio, aniosPorAsegurar, activoEn, listar, crear, cambiarEstado };
