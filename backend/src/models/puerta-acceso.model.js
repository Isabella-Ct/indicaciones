// Puertas de acceso de un parqueadero (tabla puerta_acceso). Único lugar con SQL de esta entidad.
const { pool } = require('../config/database');

/** Entidad PuertaAcceso: campos en camelCase (API) ↔ columnas snake_case (BD). */
class PuertaAcceso {
  constructor({ idPuerta, idParqueadero, nombre, tipo, estado }) {
    Object.assign(this, { idPuerta, idParqueadero, nombre, tipo, estado });
  }

  static fromRow(fila) {
    return aPuerta(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_puerta: this.idPuerta, id_parqueadero: this.idParqueadero, nombre: this.nombre, tipo: this.tipo, estado: this.estado };
  }

  toJSON() {
    return { ...this };
  }
}

const aPuerta = (f) => new PuertaAcceso({
  idPuerta: f.id_puerta,
  idParqueadero: f.id_parqueadero,
  nombre: f.nombre,
  tipo: f.tipo,
  estado: f.estado,
});

// ---------------------------------------------------------------- puertas (RF-CLD-07, RF-CLD-08)
async function listarPuertas(idParqueadero, { uso, estado }) {
  const condiciones = ['id_parqueadero = ?'];
  const valores = [idParqueadero];
  if (uso) {
    // RF-CLD-08: solo puertas activas del tipo del movimiento o mixtas.
    condiciones.push("estado = 'activo' AND tipo IN (?, 'mixta')");
    valores.push(uso);
  } else if (estado) {
    condiciones.push('estado = ?');
    valores.push(estado);
  }
  const [filas] = await pool.query(
    `SELECT id_puerta, id_parqueadero, nombre, tipo, estado FROM puerta_acceso
      WHERE ${condiciones.join(' AND ')} ORDER BY nombre`,
    valores
  );
  return filas.map(aPuerta);
}

async function obtenerPuerta(id, { conexion = pool, bloquear = false } = {}) {
  const [filas] = await conexion.query(
    `SELECT id_puerta, id_parqueadero, nombre, tipo, estado FROM puerta_acceso WHERE id_puerta = ? ${bloquear ? 'FOR UPDATE' : ''}`,
    [id]
  );
  return filas[0] ? aPuerta(filas[0]) : null;
}

async function insertarPuerta(idParqueadero, { nombre, tipo }, { conexion }) {
  const [r] = await conexion.query(
    "INSERT INTO puerta_acceso (id_parqueadero, nombre, tipo, estado) VALUES (?, ?, ?, 'activo')",
    [idParqueadero, nombre, tipo]
  );
  return r.insertId;
}

async function actualizarPuerta(id, { nombre, tipo, estado }, { conexion }) {
  await conexion.query('UPDATE puerta_acceso SET nombre = ?, tipo = ?, estado = ? WHERE id_puerta = ?', [nombre, tipo, estado, id]);
}

module.exports = { PuertaAcceso, listarPuertas, obtenerPuerta, insertarPuerta, actualizarPuerta };
