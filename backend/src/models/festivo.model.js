// Único lugar con SQL de festivos (spec 016). Las fechas DATE salen como 'AAAA-MM-DD'. Acepta una conexión opcional.
const { pool } = require('../config/database');

/** Entidad Festivo: campos en camelCase (API) ↔ columnas snake_case (BD). */
class Festivo {
  constructor({ idFestivo, fecha, nombre, fuente, estado }) {
    Object.assign(this, { idFestivo, fecha, nombre, fuente, estado });
  }

  static fromRow(fila) {
    return aFestivo(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_festivo: this.idFestivo, fecha: this.fecha, nombre: this.nombre, fuente: this.fuente, estado: this.estado };
  }

  toJSON() {
    return { ...this };
  }
}

const COLUMNAS = "id_festivo, DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, nombre, fuente, estado";

const aFestivo = (f) => f && new Festivo({ idFestivo: f.id_festivo, fecha: f.fecha, nombre: f.nombre, fuente: f.fuente, estado: f.estado });

/** RN-13 (R-05): el festivo activo de esa fecha 'AAAA-MM-DD' (o null). */
async function activoEn(fecha, { conexion = pool } = {}) {
  const [[fila]] = await conexion.query(`SELECT ${COLUMNAS} FROM festivo WHERE fecha = ? AND estado = 'activo'`, [fecha]);
  return aFestivo(fila) ?? null;
}

async function obtenerPorId(id, { conexion = pool, bloquear = false } = {}) {
  const [[fila]] = await conexion.query(`SELECT ${COLUMNAS} FROM festivo WHERE id_festivo = ? ${bloquear ? 'FOR UPDATE' : ''}`, [id]);
  return aFestivo(fila) ?? null;
}

/** Los del año, por fecha (bloqueados si es para sincronizar). */
async function delAnio(anio, { conexion = pool, bloquear = false } = {}) {
  const [filas] = await conexion.query(`SELECT ${COLUMNAS} FROM festivo WHERE YEAR(fecha) = ? ORDER BY fecha ${bloquear ? 'FOR UPDATE' : ''}`, [anio]);
  return filas.map(aFestivo);
}

/** Página del año. */
async function listar({ anio, limit, offset }) {
  const [filas] = await pool.query(`SELECT ${COLUMNAS} FROM festivo WHERE YEAR(fecha) = ? ORDER BY fecha LIMIT ? OFFSET ?`, [anio, limit, offset]);
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM festivo WHERE YEAR(fecha) = ?', [anio]);
  return { filas: filas.map(aFestivo), total: Number(total) };
}

/** ¿Hay festivos de Nager.Date en el año? (para la sincronización automática). */
async function hayDeNager(anio) {
  const [[fila]] = await pool.query("SELECT id_festivo FROM festivo WHERE YEAR(fecha) = ? AND fuente = 'nager' LIMIT 1", [anio]);
  return Boolean(fila);
}

async function insertar({ fecha, nombre, fuente }, { conexion }) {
  const [r] = await conexion.query('INSERT INTO festivo (fecha, nombre, fuente) VALUES (?, ?, ?)', [fecha, nombre, fuente]);
  return r.insertId;
}

async function cambiarNombre(id, nombre, { conexion }) {
  await conexion.query('UPDATE festivo SET nombre = ? WHERE id_festivo = ?', [nombre, id]);
}

async function cambiarEstado(id, estado, { conexion }) {
  await conexion.query('UPDATE festivo SET estado = ? WHERE id_festivo = ?', [estado, id]);
}

module.exports = { Festivo, activoEn, obtenerPorId, delAnio, listar, hayDeNager, insertar, cambiarNombre, cambiarEstado };
