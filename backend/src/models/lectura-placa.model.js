// Único lugar con SQL de las lecturas de placa (spec 014). Acepta una conexión opcional para la transacción.
const { pool } = require('../config/database');

/** Entidad LecturaPlaca: campos en camelCase (API) ↔ columnas snake_case (BD). */
class LecturaPlaca {
  constructor({ idLectura, placa, confianza, puerta, fechaHora, imagenUrl, estado, idMovimiento }) {
    Object.assign(this, { idLectura, placa, confianza, puerta, fechaHora, imagenUrl, estado, idMovimiento });
  }

  static fromRow(fila) {
    return aLectura(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_lectura: this.idLectura, placa_leida: this.placa, confianza: this.confianza, fecha_hora: this.fechaHora, imagen_url: this.imagenUrl, estado: this.estado, id_movimiento: this.idMovimiento };
  }

  toJSON() {
    return { ...this };
  }
}

const COLUMNAS = `l.id_lectura, l.placa_leida, l.confianza, l.id_puerta, p.nombre AS puerta, l.fecha_hora, l.imagen_url, l.estado,
  l.id_movimiento`;

const DESDE = 'FROM lectura_placa l JOIN puerta_acceso p ON p.id_puerta = l.id_puerta';

const aLectura = (f) =>
  f && new LecturaPlaca({
    idLectura: f.id_lectura,
    placa: f.placa_leida,
    confianza: Number(f.confianza),
    puerta: { idPuerta: f.id_puerta, nombre: f.puerta },
    fechaHora: f.fecha_hora,
    imagenUrl: f.imagen_url,
    estado: f.estado,
    idMovimiento: f.id_movimiento,
  });

async function insertar({ placa, confianza, idPuerta, fechaHora, imagenUrl }, { conexion }) {
  const [r] = await conexion.query('INSERT INTO lectura_placa (placa_leida, confianza, id_puerta, fecha_hora, imagen_url) VALUES (?, ?, ?, ?, ?)', [
    placa,
    confianza,
    idPuerta,
    fechaHora,
    imagenUrl,
  ]);
  return r.insertId;
}

async function obtenerPorId(id, { conexion = pool, bloquear = false } = {}) {
  if (bloquear) await conexion.query('SELECT id_lectura FROM lectura_placa WHERE id_lectura = ? FOR UPDATE', [id]);
  const [[fila]] = await conexion.query(`SELECT ${COLUMNAS} ${DESDE} WHERE l.id_lectura = ?`, [id]);
  return aLectura(fila) ?? null;
}

/** RF-MON-02: por puerta y estado, la más reciente primero. */
async function listar({ idPuerta, estado, limit, offset }) {
  const condiciones = [];
  const valores = [];
  if (idPuerta) {
    condiciones.push('l.id_puerta = ?');
    valores.push(idPuerta);
  }
  if (estado) {
    condiciones.push('l.estado = ?');
    valores.push(estado);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const [filas] = await pool.query(`SELECT ${COLUMNAS} ${DESDE} ${donde} ORDER BY l.fecha_hora DESC, l.id_lectura DESC LIMIT ? OFFSET ?`, [...valores, limit, offset]);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${DESDE} ${donde}`, valores);
  return { filas: filas.map(aLectura), total: Number(total) };
}

async function cambiarEstado(id, estado, { conexion = pool, idMovimiento = null } = {}) {
  await conexion.query('UPDATE lectura_placa SET estado = ?, id_movimiento = COALESCE(?, id_movimiento) WHERE id_lectura = ?', [estado, idMovimiento, id]);
}

module.exports = { LecturaPlaca, insertar, obtenerPorId, listar, cambiarEstado };
