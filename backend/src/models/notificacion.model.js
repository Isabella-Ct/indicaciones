// Único lugar con SQL de notificaciones (spec 014). Las specs 002 y 012 ya las crean; desde esta spec todas pasan por
// aquí para enviarse y reintentarse. Acepta una conexión opcional para la transacción.
const { pool } = require('../config/database');

/** Entidad Notificacion: campos en camelCase (API) ↔ columnas snake_case (BD). */
class Notificacion {
  constructor({ idNotificacion, idUsuario, tipo, titulo, mensaje, canal, enviada, intentosEnvio, leida, fecha }) {
    Object.assign(this, { idNotificacion, idUsuario, tipo, titulo, mensaje, canal, enviada, intentosEnvio, leida, fecha });
  }

  static fromRow(fila) {
    return aNotificacion(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_notificacion: this.idNotificacion, id_usuario: this.idUsuario, tipo: this.tipo, titulo: this.titulo, mensaje: this.mensaje, canal: this.canal, enviada: this.enviada, intentos_envio: this.intentosEnvio, leida: this.leida, fecha: this.fecha };
  }

  toJSON() {
    return { ...this };
  }
}

const aNotificacion = (f) =>
  f && new Notificacion({
    idNotificacion: f.id_notificacion,
    idUsuario: f.id_usuario,
    tipo: f.tipo,
    titulo: f.titulo,
    mensaje: f.mensaje,
    canal: f.canal,
    enviada: Boolean(f.enviada),
    intentosEnvio: f.intentos_envio,
    leida: Boolean(f.leida),
    fecha: f.fecha,
  });

async function insertar({ idUsuario, tipo, titulo, mensaje, canal, fecha }, { conexion = pool } = {}) {
  const [r] = await conexion.query(
    'INSERT INTO notificacion (id_usuario, tipo, titulo, mensaje, canal, enviada, leida, fecha) VALUES (?, ?, ?, ?, ?, FALSE, FALSE, ?)',
    [idUsuario, tipo, titulo.slice(0, 80), mensaje.slice(0, 300), canal, fecha]
  );
  return r.insertId;
}

async function obtenerPorId(id) {
  const [[fila]] = await pool.query('SELECT * FROM notificacion WHERE id_notificacion = ?', [id]);
  return aNotificacion(fila) ?? null;
}

/** Correo y nombre del destinatario (o null si no tiene correo). */
async function destinatario(idUsuario) {
  const [[fila]] = await pool.query('SELECT correo, nombre_completo FROM usuario WHERE id_usuario = ?', [idUsuario]);
  return fila?.correo ? { correo: fila.correo, nombre: fila.nombre_completo } : null;
}

async function marcarEnviada(id) {
  await pool.query('UPDATE notificacion SET enviada = TRUE, intentos_envio = intentos_envio + 1 WHERE id_notificacion = ?', [id]);
}

/** Suma un intento fallido y devuelve cuántos lleva. */
async function sumarIntento(id) {
  await pool.query('UPDATE notificacion SET intentos_envio = intentos_envio + 1 WHERE id_notificacion = ?', [id]);
  const [[fila]] = await pool.query('SELECT intentos_envio FROM notificacion WHERE id_notificacion = ?', [id]);
  return fila.intentos_envio;
}

/** RF-MON-07: con correo, sin enviar y con intentos disponibles (de destinatarios con correo). */
async function pendientesDeEnvio(maxIntentos) {
  const [filas] = await pool.query(
    `SELECT n.* FROM notificacion n JOIN usuario u ON u.id_usuario = n.id_usuario
      WHERE n.enviada = FALSE AND n.canal IN ('correo', 'ambos') AND n.intentos_envio < ? AND u.correo IS NOT NULL
      ORDER BY n.id_notificacion LIMIT 100`,
    [maxIntentos]
  );
  return filas.map(aNotificacion);
}

/** ¿El usuario ya tiene una notificación de ese tipo y título desde `desde`? (avisos que no se repiten). */
async function existeDesde({ idUsuario, tipo, titulo, desde }, { conexion = pool } = {}) {
  const [[fila]] = await conexion.query('SELECT id_notificacion FROM notificacion WHERE id_usuario = ? AND tipo = ? AND titulo = ? AND fecha >= ? LIMIT 1', [
    idUsuario,
    tipo,
    titulo.slice(0, 80),
    desde,
  ]);
  return Boolean(fila);
}

/** RF-MON-08: las del usuario, la más reciente primero, con el total de no leídas. */
async function listarDeUsuario({ idUsuario, leida, limit, offset }) {
  const condiciones = ['id_usuario = ?'];
  const valores = [idUsuario];
  if (leida !== undefined) {
    condiciones.push('leida = ?');
    valores.push(leida);
  }
  const donde = `WHERE ${condiciones.join(' AND ')}`;
  const [filas] = await pool.query(`SELECT * FROM notificacion ${donde} ORDER BY fecha DESC, id_notificacion DESC LIMIT ? OFFSET ?`, [...valores, limit, offset]);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM notificacion ${donde}`, valores);
  const [[{ noLeidas }]] = await pool.query('SELECT COUNT(*) AS noLeidas FROM notificacion WHERE id_usuario = ? AND leida = FALSE', [idUsuario]);
  return { filas: filas.map(aNotificacion), total: Number(total), noLeidas: Number(noLeidas) };
}

async function marcarLeida(id) {
  await pool.query('UPDATE notificacion SET leida = TRUE WHERE id_notificacion = ?', [id]);
}

module.exports = { Notificacion, insertar, obtenerPorId, destinatario, marcarEnviada, sumarIntento, pendientesDeEnvio, existeDesde, listarDeUsuario, marcarLeida };
