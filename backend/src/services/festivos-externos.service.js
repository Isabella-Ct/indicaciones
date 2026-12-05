// Cliente de la API externa Nager.Date (spec 016, research R-01, R-02): festivos públicos de Colombia por año. Usa el
// fetch de Node 20 con una espera máxima; no envía datos del usuario. Los fallos se traducen en errores de la API
// externa: 504 (tiempo agotado), 503 (sin red o error del servidor) y 502 (respuesta inválida).
const env = require('../config/env');
const { AppError } = require('../utils/errores');

const tiempoAgotado = () => new AppError(504, 'FESTIVOS_TIEMPO_AGOTADO', 'El servicio de festivos (Nager.Date) no respondió a tiempo. Intente más tarde.');
const noDisponible = () => new AppError(503, 'FESTIVOS_NO_DISPONIBLE', 'El servicio de festivos (Nager.Date) no está disponible. Intente más tarde.');
const invalida = () => new AppError(502, 'FESTIVOS_RESPUESTA_INVALIDA', 'El servicio de festivos (Nager.Date) respondió con datos inesperados.');

/**
 * GET {NAGER_URL}/PublicHolidays/{anio}/CO → el JSON tal cual (lo valida festivos.reglas.nacionales).
 * @param {number} anio
 */
async function festivosDeColombia(anio) {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), env.NAGER_TIEMPO_ESPERA_MS);
  let respuesta;
  try {
    respuesta = await fetch(`${env.NAGER_URL}/PublicHolidays/${anio}/CO`, { headers: { Accept: 'application/json' }, signal: control.signal });
  } catch (error) {
    throw error.name === 'AbortError' ? tiempoAgotado() : noDisponible();
  } finally {
    clearTimeout(temporizador);
  }
  if (respuesta.status >= 500) throw noDisponible();
  if (!respuesta.ok) throw invalida();
  try {
    return await respuesta.json();
  } catch {
    throw invalida();
  }
}

module.exports = { festivosDeColombia, invalida };
