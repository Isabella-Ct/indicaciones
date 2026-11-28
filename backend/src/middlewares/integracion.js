// Autenticación del servicio de reconocimiento de placas (spec 014, research R-02; RF-MON-01, RNF-SEG-03): clave de
// integración en el encabezado X-Clave-Integracion, comparada en tiempo constante. No es una sesión de usuario: deja
// req.integracion = { servicio: 'reconocimiento' }. Sin clave configurada (producción) siempre responde 401.
const crypto = require('node:crypto');
const env = require('../config/env');
const { errores } = require('../utils/errores');

const resumen = (texto) => crypto.createHash('sha256').update(String(texto)).digest();

function autenticarIntegracion(req, _res, next) {
  const recibida = req.get('X-Clave-Integracion');
  const esperada = env.CLAVE_INTEGRACION_PLACAS;
  // Se comparan los resúmenes (mismo largo) para no revelar la longitud de la clave.
  const valida = Boolean(esperada) && Boolean(recibida) && crypto.timingSafeEqual(resumen(recibida), resumen(esperada));
  if (!valida) return next(errores.noAutenticado('Clave de integración inválida o ausente.', 'CLAVE_INTEGRACION_INVALIDA'));
  req.integracion = { servicio: 'reconocimiento' };
  return next();
}

module.exports = { autenticarIntegracion };
