// Sesiones de usuario (jti de los JWT, RNF-SEG-03). Único lugar con SQL de esta entidad.
const { pool } = require('../config/database');

/** Entidad Sesion (tabla sesion): campos en camelCase (API) ↔ columnas snake_case (BD). */
class Sesion {
  constructor({ idSesion, jti, idUsuario, emitidaEn, expiraEn, revocadaEn, ip, createdAt, updatedAt }) {
    Object.assign(this, { idSesion, jti, idUsuario, emitidaEn, expiraEn, revocadaEn, ip, createdAt, updatedAt });
  }

  static fromRow(fila) {
    return new Sesion({ idSesion: fila.id_sesion, jti: fila.jti, idUsuario: fila.id_usuario, emitidaEn: fila.emitida_en, expiraEn: fila.expira_en, revocadaEn: fila.revocada_en, ip: fila.ip, createdAt: fila.created_at, updatedAt: fila.updated_at });
  }

  toRow() {
    return { id_sesion: this.idSesion, jti: this.jti, id_usuario: this.idUsuario, emitida_en: this.emitidaEn, expira_en: this.expiraEn, revocada_en: this.revocadaEn, ip: this.ip, created_at: this.createdAt, updated_at: this.updatedAt };
  }

  toJSON() {
    return { ...this };
  }
}

// ---------------------------------------------------------------- sesiones
async function crearSesion({ jti, idUsuario, expiraEn, ip }) {
  await pool.query(
    `INSERT INTO sesion (jti, id_usuario, emitida_en, expira_en, ip)
     VALUES (?, ?, NOW(), FROM_UNIXTIME(?), ?)`,
    [jti, idUsuario, expiraEn, ip ?? null]
  );
}

/** Sesión vigente (no revocada ni vencida) de un usuario activo, o null. Incluye el cambio pendiente. */
async function buscarSesionVigente(jti) {
  const [filas] = await pool.query(
    `SELECT s.id_sesion, s.id_usuario, u.debe_cambiar_contrasena
       FROM sesion s
       JOIN usuario u ON u.id_usuario = s.id_usuario
      WHERE s.jti = ? AND s.revocada_en IS NULL AND s.expira_en > NOW() AND u.estado = 'activo'`,
    [jti]
  );
  return filas[0] ?? null;
}

/** RF-ACC-13: revoca la sesión del token. Devuelve cuántas filas cambió. */
async function revocarSesion(jti) {
  const [r] = await pool.query('UPDATE sesion SET revocada_en = NOW() WHERE jti = ? AND revocada_en IS NULL', [jti]);
  return r.affectedRows;
}

/** Revoca todas las sesiones abiertas del usuario (restablecimiento). */
async function revocarSesionesDe(idUsuario, { conexion }) {
  const [r] = await conexion.query(
    'UPDATE sesion SET revocada_en = NOW() WHERE id_usuario = ? AND revocada_en IS NULL',
    [idUsuario]
  );
  return r.affectedRows;
}

module.exports = { Sesion, crearSesion, buscarSesionVigente, revocarSesion, revocarSesionesDe };
