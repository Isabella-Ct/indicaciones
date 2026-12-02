// Servicio de notificaciones (spec 014): RF-MON-06..08. La notificación se guarda en la transacción del evento
// (`crear`) y el correo sale después del commit (`enviar`); si falla, el control de cada minuto la reintenta hasta
// completar 3 intentos y, si no sale, queda solo en la aplicación con el fallo en la bitácora (research R-06).
const { withTransaction } = require('../../config/database');
const repositorio = require('./notificaciones.repository');
const { enviarCorreo } = require('../../services/correo.service');
const reloj = require('../../utils/reloj');
const { errores } = require('../../utils/errores');
const { registrarBitacora } = require('../../models/bitacora.model');
const { aLimites, meta } = require('../../utils/paginacion');
const { aIsoBogota } = require('../../utils/fechas');
const { MAX_INTENTOS, llevaCorreo, quedanIntentos } = require('./notificaciones.reglas');

/**
 * Guarda la notificación dentro de la transacción de quien llama y devuelve el aviso para `enviar`.
 * @param {{ idUsuario: number, tipo: string, titulo: string, mensaje: string, canal?: 'app'|'correo'|'ambos' }} datos
 */
async function crear(conexion, { idUsuario, tipo, titulo, mensaje, canal = 'ambos' }) {
  const idNotificacion = await repositorio.insertar({ idUsuario, tipo, titulo, mensaje, canal, fecha: reloj.ahora() }, { conexion });
  return { idNotificacion, idUsuario, titulo, mensaje, canal };
}

/** Un intento de envío: true si salió. Al tercer fallo deja la bitácora `fallo_correo` (RF-MON-07). */
async function intentar(aviso, { adjuntos } = {}) {
  if (!llevaCorreo(aviso.canal)) return false;
  const destino = await repositorio.destinatario(aviso.idUsuario);
  if (!destino) return false;
  const enviado = await enviarCorreo({
    para: destino.correo,
    asunto: `PARKO · ${aviso.titulo}`,
    texto: [`Hola, ${destino.nombre}.`, '', aviso.mensaje, '', 'PARKO · Sistema de Gestión de Parqueadero'].join('\n'),
    adjuntos,
  });
  if (enviado) {
    await repositorio.marcarEnviada(aviso.idNotificacion);
    return true;
  }
  const intentos = await repositorio.sumarIntento(aviso.idNotificacion);
  if (!quedanIntentos(intentos)) {
    await withTransaction((conexion) =>
      registrarBitacora(conexion, {
        idUsuario: null,
        accion: 'fallo_correo',
        entidad: 'notificacion',
        idRegistro: aviso.idNotificacion,
        nuevo: { intentos, titulo: aviso.titulo, canal: 'solo en la aplicación' },
      })
    );
  }
  return false;
}

/** Envía los avisos después del commit (un intento cada uno). `adjuntos` opcionales para todos (p. ej. el PDF). */
async function enviar(avisos, opciones = {}) {
  const resultados = [];
  for (const aviso of avisos) resultados.push(await intentar(aviso, opciones));
  return resultados;
}

/** RF-MON-07: reintenta las pendientes con intentos disponibles (control de cada minuto). Devuelve cuántas salieron. */
async function reintentar() {
  let enviadas = 0;
  for (const n of await repositorio.pendientesDeEnvio(MAX_INTENTOS)) {
    if (await intentar(n)) enviadas += 1;
  }
  return enviadas;
}

/** ¿Ya se avisó hoy lo mismo? (avisos diarios que no deben repetirse al reiniciar). */
const yaAvisado = (conexion, datos) => repositorio.existeDesde(datos, { conexion });

// ---------------------------------------------------------------- HU-62
const publica = (n) => {
  const { canal: _c, intentosEnvio: _i, idUsuario: _u, ...resto } = n;
  return { ...resto, fecha: aIsoBogota(n.fecha) };
};

/** RF-MON-08: las del usuario de la sesión, la más reciente primero, con `meta.noLeidas`. */
async function mias(filtros, actor) {
  const leida = filtros.leida === undefined ? undefined : filtros.leida === 'true';
  const { filas, total, noLeidas } = await repositorio.listarDeUsuario({ idUsuario: actor.idUsuario, leida, ...aLimites(filtros) });
  return { data: filas.map(publica), meta: { ...meta(filtros, total), noLeidas } };
}

/** RF-MON-08: solo las propias; la de otro usuario responde 404 (no se revela que existe). */
async function marcarLeida(id, actor) {
  const n = await repositorio.obtenerPorId(id);
  if (!n || n.idUsuario !== actor.idUsuario) throw errores.noEncontrado('Notificación no encontrada.', 'NOTIFICACION_NO_ENCONTRADA');
  if (!n.leida) await repositorio.marcarLeida(id);
  return publica({ ...n, leida: true });
}

module.exports = { crear, enviar, reintentar, yaAvisado, mias, marcarLeida };
