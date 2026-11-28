// Reglas puras de notificaciones (spec 014, research R-06): canal con correo y reintentos (RF-MON-07). Sin BD ni HTTP.

const MAX_INTENTOS = 3;

/** ¿La notificación se envía por correo? */
const llevaCorreo = (canal) => canal === 'correo' || canal === 'ambos';

/** ¿Se puede volver a intentar el envío? (el primer intento es el envío inicial). */
const quedanIntentos = (intentos) => intentos < MAX_INTENTOS;

module.exports = { MAX_INTENTOS, llevaCorreo, quedanIntentos };
