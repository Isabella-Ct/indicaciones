// Traduce HTTP ↔ servicio de festivos (sin SQL ni reglas de negocio).
const servicio = require('../services/festivos.service');
const { ok, creado } = require('../utils/respuesta');

const actor = (req) => ({ idUsuario: req.usuario.idUsuario, permisos: req.usuario.permisos, ip: req.ip });

module.exports = {
  listar: async (req, res) => {
    const { data, meta } = await servicio.listar(req.validado.query);
    return ok(res, data, meta);
  },
  crear: async (req, res) => creado(res, await servicio.crear(req.validado.body, actor(req))),
  cambiarEstado: async (req, res) => ok(res, await servicio.cambiarEstado(req.validado.params.id, req.validado.body, actor(req))),
  sincronizar: async (req, res) => ok(res, await servicio.sincronizar(req.validado.body, actor(req))),
};
