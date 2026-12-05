// Único lugar con SQL de alertas (spec 014) y de los conteos que las disparan (ocupación y permanencias). Las specs
// 009 y 013 ya insertan sus alertas («sin_tarifa», «incidencia») en la misma tabla. Acepta una conexión opcional.
const { pool } = require('../config/database');

/** Entidad Alerta: campos en camelCase (API) ↔ columnas snake_case (BD). */
class Alerta {
  constructor({ idAlerta, tipo, mensaje, referencia, fecha, leida }) {
    Object.assign(this, { idAlerta, tipo, mensaje, referencia, fecha, leida });
  }

  static fromRow(fila) {
    return aAlerta(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_alerta: this.idAlerta, tipo: this.tipo, mensaje: this.mensaje, referencia: this.referencia, fecha: this.fecha, leida: this.leida };
  }

  toJSON() {
    return { ...this };
  }
}

const aAlerta = (f) => f && new Alerta({ idAlerta: f.id_alerta, tipo: f.tipo, mensaje: f.mensaje, referencia: f.referencia, fecha: f.fecha, leida: Boolean(f.leida) });

async function insertar({ tipo, mensaje, referencia, fecha }, { conexion = pool } = {}) {
  const [r] = await conexion.query('INSERT INTO alerta (tipo, mensaje, referencia, fecha) VALUES (?, ?, ?, ?)', [tipo, mensaje.slice(0, 200), referencia, fecha]);
  return r.insertId;
}

/** ¿Ya hay una alerta de ese tipo y referencia? (`soloNoLeidas`: solo cuenta las que siguen sin leer). */
async function existe({ tipo, referencia, soloNoLeidas }, { conexion = pool } = {}) {
  const [[fila]] = await conexion.query(
    `SELECT id_alerta FROM alerta WHERE tipo = ? AND referencia = ? ${soloNoLeidas ? 'AND leida = FALSE' : ''} LIMIT 1`,
    [tipo, referencia]
  );
  return Boolean(fila);
}

async function obtenerPorId(id) {
  const [[fila]] = await pool.query('SELECT * FROM alerta WHERE id_alerta = ?', [id]);
  return aAlerta(fila) ?? null;
}

/** RF-MON-05: la más reciente primero, con el total de no leídas. */
async function listar({ leida, tipo, limit, offset }) {
  const condiciones = [];
  const valores = [];
  if (leida !== undefined) {
    condiciones.push('leida = ?');
    valores.push(leida);
  }
  if (tipo) {
    condiciones.push('tipo = ?');
    valores.push(tipo);
  }
  const donde = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const [filas] = await pool.query(`SELECT * FROM alerta ${donde} ORDER BY fecha DESC, id_alerta DESC LIMIT ? OFFSET ?`, [...valores, limit, offset]);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM alerta ${donde}`, valores);
  const [[{ noLeidas }]] = await pool.query('SELECT COUNT(*) AS noLeidas FROM alerta WHERE leida = FALSE');
  return { filas: filas.map(aAlerta), total: Number(total), noLeidas: Number(noLeidas) };
}

async function marcarLeida(id) {
  await pool.query('UPDATE alerta SET leida = TRUE WHERE id_alerta = ?', [id]);
}

/** Ocupación de un tipo en un parqueadero: celdas ocupadas y celdas no inhabilitadas. */
async function ocupacion(idParqueadero, tipo) {
  const [[fila]] = await pool.query(
    `SELECT SUM(c.estado = 'ocupada') AS ocupadas, SUM(c.estado <> 'inhabilitada') AS total, MAX(p.nombre) AS parqueadero
       FROM celda c JOIN parqueadero p ON p.id_parqueadero = c.id_parqueadero
      WHERE c.id_parqueadero = ? AND c.tipo_vehiculo = ?`,
    [idParqueadero, tipo]
  );
  return { ocupadas: Number(fila.ocupadas ?? 0), total: Number(fila.total ?? 0), parqueadero: fila.parqueadero };
}

/** Movimientos abiertos desde `limite` o antes que todavía no tienen alerta de permanencia (bloqueados). */
async function permanenciasSinAlerta(limite, { conexion }) {
  const [filas] = await conexion.query(
    `SELECT m.id_movimiento, m.fecha_hora_entrada, v.placa, c.codigo AS celda
       FROM movimiento m JOIN vehiculo v ON v.id_vehiculo = m.id_vehiculo JOIN celda c ON c.id_celda = m.id_celda
      WHERE m.estado = 'abierto' AND m.fecha_hora_entrada <= ?
        AND NOT EXISTS (SELECT 1 FROM alerta a WHERE a.tipo = 'permanencia_larga' AND a.referencia = CONCAT('permanencia:', m.id_movimiento))
      ORDER BY m.fecha_hora_entrada FOR UPDATE`,
    [limite]
  );
  return filas.map((f) => ({ idMovimiento: f.id_movimiento, entrada: f.fecha_hora_entrada, placa: f.placa, celda: f.celda }));
}

module.exports = { Alerta, insertar, existe, obtenerPorId, listar, marcarLeida, ocupacion, permanenciasSinAlerta };
