// Alertas para el Administrador (spec 014): RF-MON-04, RF-MON-05. `crear` la usan los generadores (rechazo por pico
// y placa, ocupación alta, permanencia larga y lectura dudosa) sin duplicar (research R-04); las de «sin tarifa»
// (spec 009) e «incidencia» (spec 013) ya se escriben en la misma tabla.
const { withTransaction } = require('../../config/database');
const repositorio = require('./alertas.repository');
const reloj = require('../../utils/reloj');
const { errores } = require('../../utils/errores');
const { aLimites, meta } = require('../../utils/paginacion');
const { aIsoBogota, formatearFechaHora } = require('../../utils/fechas');
const { enlaceDe, ocupacionAlta, MINUTOS_PERMANENCIA } = require('./alertas.reglas');

const TIPO_VEHICULO = { carro: 'carros', moto: 'motos' };

/**
 * Crea la alerta. `unica`: 'siempre' (no se repite nunca para esa referencia), 'sinLeer' (no se repite mientras la
 * anterior siga sin leer) o undefined (siempre se crea). Devuelve true si la creó.
 */
async function crear(conexion, { tipo, mensaje, referencia, unica }) {
  if (unica && (await repositorio.existe({ tipo, referencia, soloNoLeidas: unica === 'sinLeer' }, { conexion }))) return false;
  await repositorio.insertar({ tipo, mensaje, referencia, fecha: reloj.ahora() }, { conexion });
  return true;
}

/** Alerta para la API: fecha en ISO de Bogotá y enlace al registro relacionado (RF-MON-05). */
const publica = (a) => {
  const { referencia, ...resto } = a;
  return { ...resto, referencia, enlace: enlaceDe(referencia), fecha: aIsoBogota(a.fecha) };
};

// ---------------------------------------------------------------- HU-60
/** RF-MON-05: la más reciente primero, con `meta.noLeidas`. */
async function listar(filtros) {
  const leida = filtros.leida === undefined ? undefined : filtros.leida === 'true';
  const { filas, total, noLeidas } = await repositorio.listar({ leida, tipo: filtros.tipo, ...aLimites(filtros) });
  return { data: filas.map(publica), meta: { ...meta(filtros, total), noLeidas } };
}

async function marcarLeida(id) {
  const alerta = await repositorio.obtenerPorId(id);
  if (!alerta) throw errores.noEncontrado('Alerta no encontrada.', 'ALERTA_NO_ENCONTRADA');
  if (!alerta.leida) await repositorio.marcarLeida(id);
  return publica({ ...alerta, leida: true });
}

// ---------------------------------------------------------------- generadores (RF-MON-04)
/** Ocupación de un tipo en un parqueadero mayor al 90 %: una alerta mientras la anterior siga sin leer. */
async function revisarOcupacion({ idParqueadero, tipo }) {
  const o = await repositorio.ocupacion(idParqueadero, tipo);
  if (!ocupacionAlta(o)) return false;
  const porcentaje = Math.round((o.ocupadas / o.total) * 100);
  return withTransaction((conexion) =>
    crear(conexion, {
      tipo: 'ocupacion_alta',
      mensaje: `Ocupación de ${TIPO_VEHICULO[tipo]} en ${o.parqueadero}: ${porcentaje} % (${o.ocupadas} de ${o.total} celdas)`,
      referencia: `ocupacion:${idParqueadero}:${tipo}`,
      unica: 'sinLeer',
    })
  );
}

/** Vehículos con 24 horas o más dentro: una alerta por movimiento (lo llama el control de cada minuto). */
async function controlarPermanencias(ahora = reloj.ahora()) {
  const limite = new Date(new Date(ahora).getTime() - MINUTOS_PERMANENCIA * 60000);
  return withTransaction(async (conexion) => {
    const pendientes = await repositorio.permanenciasSinAlerta(limite, { conexion });
    for (const m of pendientes) {
      await crear(conexion, {
        tipo: 'permanencia_larga',
        mensaje: `${m.placa} lleva más de 24 horas dentro (celda ${m.celda}, entró el ${formatearFechaHora(m.entrada)})`,
        referencia: `permanencia:${m.idMovimiento}`,
        unica: 'siempre',
      });
    }
    return pendientes.length;
  });
}

module.exports = { crear, listar, marcarLeida, revisarOcupacion, controlarPermanencias };
