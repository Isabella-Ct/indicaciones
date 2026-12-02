// Traduce HTTP ↔ servicio de lecturas de placa (sin SQL ni reglas de negocio).
const servicio = require('../services/lecturas.service');
const { ok, creado } = require('../utils/respuesta');

const actor = (req) => ({ idUsuario: req.usuario.idUsuario, permisos: req.usuario.permisos, ip: req.ip });

module.exports = {
  recibir: async (req, res) => creado(res, await servicio.recibir(req.validado.body)),
  listar: async (req, res) => {
    const { data, meta } = await servicio.listar(req.validado.query);
    return ok(res, data, meta);
  },
  descartar: async (req, res) => ok(res, await servicio.descartar(req.validado.params.id, actor(req))),
};
