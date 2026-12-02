// Comprobación de que la base de datos responda (GET /health).
const { pool } = require('../config/database');

async function ping(conexion = pool) {
  await conexion.query('SELECT 1');
}

module.exports = { ping };
