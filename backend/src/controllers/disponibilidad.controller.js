// GET /api/v1/disponibilidad — público (RNF-SEG-03), sin caché.
const servicio = require('../services/disponibilidad.service');
const { ok } = require('../utils/respuesta');

async function consultar(req, res) {
  res.set('Cache-Control', 'no-store');
  return ok(res, await servicio.consultar(req.validado.query));
}

module.exports = { consultar };
