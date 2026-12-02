// Único lugar con SQL de los reportes e indicadores (spec 015). Solo lectura. Los movimientos y las facturas anulados
// no cuentan (RN-30); el listado de usuarios nunca lee columnas de autenticación (RNF-PRI-02).
const { pool } = require('../../config/database');

const NO_ANULADO = "m.estado <> 'anulado'";

/** Total de filas + página. */
async function pagina(sql, valores, { limit, offset }) {
  const [filas] = await pool.query(`${sql} LIMIT ? OFFSET ?`, [...valores, limit, offset]);
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM (${sql}) AS t`, valores);
  return { filas, total: Number(total) };
}

// ---------------------------------------------------------------- HU-63
/** RF-REP-01: datos del usuario sin autenticación (ni contraseña, ni contraseña temporal, ni foto). */
const usuarios = (limites) =>
  pagina(
    `SELECT u.id_usuario, u.tipo_documento, u.numero_documento, u.nombre_completo, u.correo, u.celular, r.nombre AS rol,
            u.estado, u.acepta_tratamiento_datos, u.fecha_autorizacion, u.created_at
       FROM usuario u JOIN rol r ON r.id_rol = u.id_rol ORDER BY u.nombre_completo, u.id_usuario`,
    [],
    limites
  );

/** RF-REP-02. */
const vehiculos = (limites) =>
  pagina(
    `SELECT v.placa, v.tipo, v.marca, v.modelo, v.color, v.estado, u.nombre_completo AS propietario,
            CONCAT(u.tipo_documento, ' ', u.numero_documento) AS documento
       FROM vehiculo v LEFT JOIN usuario u ON u.id_usuario = v.id_propietario ORDER BY v.placa`,
    [],
    limites
  );

/** RF-REP-03: entradas no anuladas del rango. */
const entradas = ({ desde, hasta }, limites) =>
  pagina(
    `SELECT m.fecha_hora_entrada AS fecha, v.placa, v.tipo, p.nombre AS puerta, c.codigo AS celda, t.codigo AS ticket
       FROM movimiento m JOIN vehiculo v ON v.id_vehiculo = m.id_vehiculo JOIN celda c ON c.id_celda = m.id_celda
       JOIN puerta_acceso p ON p.id_puerta = m.id_puerta_entrada LEFT JOIN ticket t ON t.id_movimiento = m.id_movimiento
      WHERE ${NO_ANULADO} AND m.fecha_hora_entrada >= ? AND m.fecha_hora_entrada < ?
      ORDER BY m.fecha_hora_entrada, m.id_movimiento`,
    [desde, hasta],
    limites
  );

/** RF-REP-03: salidas (movimientos cerrados) del rango. */
const salidas = ({ desde, hasta }, limites) =>
  pagina(
    `SELECT m.fecha_hora_salida AS fecha, v.placa, v.tipo, p.nombre AS puerta, c.codigo AS celda, m.minutos_estadia AS minutos
       FROM movimiento m JOIN vehiculo v ON v.id_vehiculo = m.id_vehiculo JOIN celda c ON c.id_celda = m.id_celda
       JOIN puerta_acceso p ON p.id_puerta = m.id_puerta_salida
      WHERE m.estado = 'cerrado' AND m.fecha_hora_salida >= ? AND m.fecha_hora_salida < ?
      ORDER BY m.fecha_hora_salida, m.id_movimiento`,
    [desde, hasta],
    limites
  );

/** RF-REP-04. */
const incidencias = ({ desde, hasta }, limites) =>
  pagina(
    `SELECT i.codigo, i.tipo, v.placa, i.fecha_hora_evento AS fecha, i.estado
       FROM incidencia i JOIN vehiculo v ON v.id_vehiculo = i.id_vehiculo
      WHERE i.fecha_hora_evento >= ? AND i.fecha_hora_evento < ? ORDER BY i.fecha_hora_evento, i.id_incidencia`,
    [desde, hasta],
    limites
  );

// ---------------------------------------------------------------- HU-64
/** RF-REP-06: vehículos activos (registrados) para evaluar su dígito contra la restricción del día. */
async function vehiculosActivos() {
  const [filas] = await pool.query(
    `SELECT v.placa, v.tipo, u.nombre_completo AS propietario FROM vehiculo v LEFT JOIN usuario u ON u.id_usuario = v.id_propietario
      WHERE v.estado = 'activo' ORDER BY v.placa`
  );
  return filas;
}

/** RF-REP-06: intentos de entrada rechazados en el rango. */
async function rechazos({ desde, hasta }) {
  const [filas] = await pool.query(
    `SELECT r.fecha_hora AS fecha, r.placa, r.tipo_vehiculo AS tipo, p.nombre AS puerta, r.motivo
       FROM ingreso_rechazado r JOIN puerta_acceso p ON p.id_puerta = r.id_puerta
      WHERE r.fecha_hora >= ? AND r.fecha_hora < ? ORDER BY r.fecha_hora`,
    [desde, hasta]
  );
  return filas;
}

/** Celdas no inhabilitadas por tipo (base de los porcentajes). */
async function celdasPorTipo() {
  const [filas] = await pool.query(
    `SELECT c.tipo_vehiculo AS tipo, COUNT(*) AS total, SUM(c.estado = 'ocupada') AS ocupadas
       FROM celda c JOIN parqueadero p ON p.id_parqueadero = c.id_parqueadero
      WHERE c.estado <> 'inhabilitada' AND p.estado = 'activo' GROUP BY c.tipo_vehiculo`
  );
  return Object.fromEntries(filas.map((f) => [f.tipo, { total: Number(f.total), ocupadas: Number(f.ocupadas) }]));
}

/** RF-REP-07: celdas distintas que tuvieron un vehículo dentro en el rango, por tipo. */
async function celdasUsadas({ desde, hasta }) {
  const [filas] = await pool.query(
    `SELECT c.tipo_vehiculo AS tipo, COUNT(DISTINCT m.id_celda) AS usadas, COUNT(*) AS movimientos
       FROM movimiento m JOIN celda c ON c.id_celda = m.id_celda
      WHERE ${NO_ANULADO} AND m.fecha_hora_entrada < ? AND (m.fecha_hora_salida IS NULL OR m.fecha_hora_salida > ?)
      GROUP BY c.tipo_vehiculo`,
    [hasta, desde]
  );
  return Object.fromEntries(filas.map((f) => [f.tipo, { usadas: Number(f.usadas), movimientos: Number(f.movimientos) }]));
}

/** Minutos de un movimiento: los de su estadía o, si sigue dentro, hasta `ahora`. */
const MINUTOS = 'COALESCE(m.minutos_estadia, TIMESTAMPDIFF(MINUTE, m.fecha_hora_entrada, ?))';

/** RF-REP-08: top 10 de celdas por movimientos y horas. */
async function celdasTop({ desde, hasta, ahora }) {
  const [filas] = await pool.query(
    `SELECT c.codigo AS celda, c.tipo_vehiculo AS tipo, pq.nombre AS parqueadero, COUNT(*) AS movimientos, SUM(${MINUTOS}) AS minutos
       FROM movimiento m JOIN celda c ON c.id_celda = m.id_celda JOIN parqueadero pq ON pq.id_parqueadero = c.id_parqueadero
      WHERE ${NO_ANULADO} AND m.fecha_hora_entrada >= ? AND m.fecha_hora_entrada < ?
      GROUP BY m.id_celda, c.codigo, c.tipo_vehiculo, pq.nombre ORDER BY movimientos DESC, minutos DESC, c.codigo LIMIT 10`,
    [ahora, desde, hasta]
  );
  return filas;
}

/** RF-REP-08: top 10 de vehículos por movimientos y horas. */
async function vehiculosTop({ desde, hasta, ahora }) {
  const [filas] = await pool.query(
    `SELECT v.placa, v.tipo, u.nombre_completo AS propietario, COUNT(*) AS movimientos, SUM(${MINUTOS}) AS minutos
       FROM movimiento m JOIN vehiculo v ON v.id_vehiculo = m.id_vehiculo LEFT JOIN usuario u ON u.id_usuario = v.id_propietario
      WHERE ${NO_ANULADO} AND m.fecha_hora_entrada >= ? AND m.fecha_hora_entrada < ?
      GROUP BY m.id_vehiculo, v.placa, v.tipo, u.nombre_completo ORDER BY movimientos DESC, minutos DESC, v.placa LIMIT 10`,
    [ahora, desde, hasta]
  );
  return filas;
}

/** RF-REP-09: movimientos no anulados que se cruzan con el rango (entrada y salida). */
async function movimientosDelRango({ desde, hasta }) {
  const [filas] = await pool.query(
    `SELECT m.fecha_hora_entrada AS entrada, m.fecha_hora_salida AS salida FROM movimiento m
      WHERE ${NO_ANULADO} AND m.fecha_hora_entrada < ? AND (m.fecha_hora_salida IS NULL OR m.fecha_hora_salida > ?)`,
    [hasta, desde]
  );
  return filas;
}

// ---------------------------------------------------------------- HU-65
/** RF-REP-10, RF-REP-11: facturas del rango con su pago, concepto y tipo de vehículo. */
async function facturas({ desde, hasta, limite }) {
  const [filas] = await pool.query(
    `SELECT f.numero, f.fecha_emision AS fecha, f.total, f.estado, pg.metodo,
            IF(f.id_membresia IS NULL, 'servicio', 'membresia') AS concepto, COALESCE(vm.tipo, vb.tipo) AS tipo_vehiculo,
            COALESCE(vm.placa, vb.placa) AS placa
       FROM factura f
       LEFT JOIN pago pg ON pg.id_factura = f.id_factura
       LEFT JOIN liquidacion l ON l.id_liquidacion = f.id_liquidacion
       LEFT JOIN movimiento m ON m.id_movimiento = l.id_movimiento
       LEFT JOIN vehiculo vm ON vm.id_vehiculo = m.id_vehiculo
       LEFT JOIN membresia mb ON mb.id_membresia = f.id_membresia
       LEFT JOIN vehiculo vb ON vb.id_vehiculo = mb.id_vehiculo
      WHERE f.fecha_emision >= ? AND f.fecha_emision < ? ORDER BY f.fecha_emision, f.id_factura LIMIT ?`,
    [desde, hasta, limite]
  );
  return filas.map((f) => ({ ...f, total: Number(f.total) }));
}

// ---------------------------------------------------------------- HU-66
/** RF-REP-13: conteos del periodo y del momento. */
async function conteos({ desde, hasta, hoy, mes }) {
  const [[e]] = await pool.query(`SELECT COUNT(*) AS n FROM movimiento m WHERE ${NO_ANULADO} AND m.fecha_hora_entrada >= ? AND m.fecha_hora_entrada < ?`, [desde, hasta]);
  const [[s]] = await pool.query(
    "SELECT COUNT(*) AS n, AVG(m.minutos_estadia) AS promedio FROM movimiento m WHERE m.estado = 'cerrado' AND m.fecha_hora_salida >= ? AND m.fecha_hora_salida < ?",
    [desde, hasta]
  );
  const ingresos = async (r) => {
    const [[f]] = await pool.query("SELECT COALESCE(SUM(total), 0) AS total FROM factura WHERE estado = 'emitida' AND fecha_emision >= ? AND fecha_emision < ?", [r.desde, r.hasta]);
    return Number(f.total);
  };
  const [[mb]] = await pool.query("SELECT COUNT(*) AS n FROM membresia WHERE estado = 'activa'");
  const [[inc]] = await pool.query("SELECT COUNT(*) AS n FROM incidencia WHERE estado <> 'cerrada'");
  return {
    entradas: Number(e.n),
    salidas: Number(s.n),
    tiempoPromedioMinutos: s.promedio === null ? 0 : Math.round(Number(s.promedio)),
    ingresos: await ingresos({ desde, hasta }),
    ingresosHoy: await ingresos(hoy),
    ingresosMes: await ingresos(mes),
    membresiasActivas: Number(mb.n),
    incidenciasAbiertas: Number(inc.n),
  };
}

module.exports = {
  usuarios,
  vehiculos,
  entradas,
  salidas,
  incidencias,
  vehiculosActivos,
  rechazos,
  celdasPorTipo,
  celdasUsadas,
  celdasTop,
  vehiculosTop,
  movimientosDelRango,
  facturas,
  conteos,
};
