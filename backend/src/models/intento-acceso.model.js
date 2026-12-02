// Intentos de acceso (RN-07: bloqueo por intentos fallidos). Único lugar con SQL de esta entidad.
const { pool } = require('../config/database');
const { LOGIN_VENTANA_MIN } = require('../utils/constantes');

/** Entidad IntentoAcceso (tabla intento_acceso): campos en camelCase (API) ↔ columnas snake_case (BD). */
class IntentoAcceso {
  constructor({ idIntento, numeroDocumento, exitoso, ip, fecha, createdAt, updatedAt }) {
    Object.assign(this, { idIntento, numeroDocumento, exitoso, ip, fecha, createdAt, updatedAt });
  }

  static fromRow(fila) {
    return new IntentoAcceso({ idIntento: fila.id_intento, numeroDocumento: fila.numero_documento, exitoso: fila.exitoso, ip: fila.ip, fecha: fila.fecha, createdAt: fila.created_at, updatedAt: fila.updated_at });
  }

  toRow() {
    return { id_intento: this.idIntento, numero_documento: this.numeroDocumento, exitoso: this.exitoso, ip: this.ip, fecha: this.fecha, created_at: this.createdAt, updated_at: this.updatedAt };
  }

  toJSON() {
    return { ...this };
  }
}

// ---------------------------------------------------------------- intentos (RN-07)
async function registrarIntento({ numeroDocumento, exitoso, ip }) {
  await pool.query(
    'INSERT INTO intento_acceso (numero_documento, exitoso, ip, fecha) VALUES (?, ?, ?, NOW())',
    [numeroDocumento, exitoso, ip ?? null]
  );
}

/** Fallos del documento en la ventana, posteriores a su último ingreso exitoso (data-model.md). */
async function fallosRecientes(numeroDocumento) {
  const [[{ fallos }]] = await pool.query(
    `SELECT COUNT(*) AS fallos FROM intento_acceso
      WHERE numero_documento = ? AND exitoso = FALSE
        AND fecha > NOW() - INTERVAL ? MINUTE
        AND fecha > COALESCE(
          (SELECT MAX(fecha) FROM intento_acceso WHERE numero_documento = ? AND exitoso = TRUE),
          '1000-01-01')`,
    [numeroDocumento, LOGIN_VENTANA_MIN, numeroDocumento]
  );
  return Number(fallos);
}

module.exports = { IntentoAcceso, registrarIntento, fallosRecientes };
