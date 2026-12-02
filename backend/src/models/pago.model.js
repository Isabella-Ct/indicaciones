// Pagos (tabla pago): pagos abiertos de un turno, asignación a un cierre de caja e inserción. Único lugar con SQL de esta entidad.
const { pool } = require('../config/database');

/** Entidad Pago: campos en camelCase (API) ↔ columnas snake_case (BD). */
class Pago {
  constructor({ idPago, metodo, valor, fecha, idFactura, numero, estado, total, placa }) {
    Object.assign(this, { idPago, metodo, valor, fecha, idFactura, numero, estado, total, placa });
  }

  static fromRow(fila) {
    return aPago(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_pago: this.idPago, metodo: this.metodo, valor: this.valor, fecha: this.fecha, id_factura: this.idFactura, numero: this.numero, estado: this.estado, total: this.total };
  }

  toJSON() {
    return { ...this };
  }
}

const numero = (v) => (v === null || v === undefined ? null : Number(v));

const COLUMNAS_PAGO = `pg.id_pago, pg.metodo, pg.valor, pg.fecha, f.id_factura, f.numero, f.estado, f.total, v.placa`;

const DESDE_PAGO = `FROM pago pg
  JOIN factura f ON f.id_factura = pg.id_factura
  LEFT JOIN liquidacion l ON l.id_liquidacion = f.id_liquidacion
  LEFT JOIN movimiento m ON m.id_movimiento = l.id_movimiento
  LEFT JOIN vehiculo v ON v.id_vehiculo = m.id_vehiculo`;

const aPago = (f) => new Pago({
  idPago: f.id_pago,
  metodo: f.metodo,
  valor: numero(f.valor),
  fecha: f.fecha,
  idFactura: f.id_factura,
  numero: f.numero,
  estado: f.estado,
  total: numero(f.total),
  placa: f.placa ?? null,
});

/** Pagos del turno abierto del operador; con `bloquear` toma las filas (cierre). */
async function pagosAbiertos(idOperador, { conexion = pool, bloquear = false } = {}) {
  const [filas] = await conexion.query(
    `SELECT ${COLUMNAS_PAGO} ${DESDE_PAGO} WHERE pg.id_operador = ? AND pg.id_cierre IS NULL ORDER BY pg.fecha, pg.id_pago ${bloquear ? 'FOR UPDATE' : ''}`,
    [idOperador]
  );
  return filas.map(aPago);
}

async function asignarCierre(idsPago, idCierre, { conexion }) {
  await conexion.query('UPDATE pago SET id_cierre = ? WHERE id_pago IN (?)', [idCierre, idsPago]);
}

async function insertarPago({ idFactura, metodo, valor, valorRecibido, cambio, referencia, idOperador, fecha }, { conexion }) {
  const [r] = await conexion.query(
    `INSERT INTO pago (id_factura, metodo, valor, valor_recibido, cambio, referencia, id_operador, fecha)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [idFactura, metodo, valor, valorRecibido ?? null, cambio ?? null, referencia ?? null, idOperador, fecha]
  );
  return r.insertId;
}

module.exports = { Pago, pagosAbiertos, asignarCierre, insertarPago };
