// Estado del servidor y de la base de datos.
const servicio = require('../services/salud.service');
const { ok } = require('../utils/respuesta');

async function estado(_req, res) {
  return ok(res, await servicio.estado());
}

module.exports = { estado };
