// Traduce HTTP ↔ servicio de alertas (sin SQL ni reglas de negocio).
const servicio = require('../services/alertas.service');
const { ok } = require('../utils/respuesta');

module.exports = {
  listar: async (req, res) => {
    const { data, meta } = await servicio.listar(req.validado.query);
    return ok(res, data, meta);
  },
  marcarLeida: async (req, res) => ok(res, await servicio.marcarLeida(req.validado.params.id)),
};
