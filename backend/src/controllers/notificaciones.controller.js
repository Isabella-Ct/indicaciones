// Traduce HTTP ↔ servicio de notificaciones (sin SQL ni reglas de negocio).
const servicio = require('../services/notificaciones.service');
const { ok } = require('../utils/respuesta');

const actor = (req) => ({ idUsuario: req.usuario.idUsuario, permisos: req.usuario.permisos, ip: req.ip });

module.exports = {
  mias: async (req, res) => {
    const { data, meta } = await servicio.mias(req.validado.query, actor(req));
    return ok(res, data, meta);
  },
  marcarLeida: async (req, res) => ok(res, await servicio.marcarLeida(req.validado.params.id, actor(req))),
};
