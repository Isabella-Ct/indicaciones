// Reglas puras de festivos (spec 016, research R-01, R-04): qué parte de la respuesta de Nager.Date se usa y qué hacer
// con cada festivo al sincronizar. Sin BD ni HTTP.

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Festivos nacionales de la respuesta de Nager.Date (`global` y tipo `Public`) como { fecha, nombre }, o null si la
 * respuesta no tiene el formato esperado (→ 502). Solo se aceptan fechas del año pedido.
 * @param {unknown} respuesta cuerpo JSON de GET /PublicHolidays/{año}/CO
 * @param {number} anio
 * @returns {Array<{ fecha: string, nombre: string }> | null}
 */
function nacionales(respuesta, anio) {
  if (!Array.isArray(respuesta)) return null;
  const validos = [];
  for (const f of respuesta) {
    if (!f || typeof f !== 'object' || !FECHA.test(String(f.date)) || typeof f.localName !== 'string' || !f.localName.trim()) return null;
    if (!f.date.startsWith(`${anio}-`)) return null;
    const esNacional = f.global !== false && (!Array.isArray(f.types) || f.types.includes('Public'));
    if (esNacional) validos.push({ fecha: f.date, nombre: f.localName.trim().slice(0, 80) });
  }
  return validos;
}

/**
 * RF de la sincronización (R-04): qué se hace con un festivo recibido según lo guardado.
 * @param {{ fuente: string, nombre: string } | null} guardado
 * @param {{ nombre: string }} recibido
 * @returns {'agregar' | 'actualizar' | 'sin_cambios'}
 */
function accionAlSincronizar(guardado, recibido) {
  if (!guardado) return 'agregar';
  if (guardado.fuente === 'manual' || guardado.nombre === recibido.nombre) return 'sin_cambios';
  return 'actualizar';
}

module.exports = { nacionales, accionAlSincronizar };
