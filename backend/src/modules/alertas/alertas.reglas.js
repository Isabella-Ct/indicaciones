// Reglas puras de alertas (spec 014, research R-04, R-05): enlace al registro relacionado, ocupación alta y
// permanencia larga (RF-MON-04, RF-MON-05). Sin BD ni HTTP.

const UMBRAL_OCUPACION = 0.9;
const MINUTOS_PERMANENCIA = 24 * 60;

/** RF-MON-05: referencia '<registro>:<id>' → enlace de la interfaz (o null). */
function enlaceDe(referencia) {
  const [registro, id] = String(referencia ?? '').split(':');
  if (registro === 'incidencia' && id) return `/incidencia.html?id=${id}`;
  if (['movimiento', 'permanencia', 'rechazo', 'lectura'].includes(registro)) return '/movimientos.html';
  if (registro === 'ocupacion') return '/celdas.html';
  return null;
}

/** RF-MON-04: más del 90 % de las celdas no inhabilitadas del tipo están ocupadas. */
const ocupacionAlta = ({ ocupadas, total }) => total > 0 && ocupadas / total > UMBRAL_OCUPACION;

/** RF-MON-04 / HU-60 E1: el vehículo cumple 24 horas dentro. */
const permanenciaLarga = (entrada, ahora) => new Date(ahora).getTime() - new Date(entrada).getTime() >= MINUTOS_PERMANENCIA * 60000;

module.exports = { enlaceDe, ocupacionAlta, permanenciaLarga, UMBRAL_OCUPACION, MINUTOS_PERMANENCIA };
