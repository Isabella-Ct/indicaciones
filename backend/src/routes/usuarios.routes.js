// /api/v1/usuarios — SRS Apéndice B.1 §4.2 (spec 002-gestion-usuarios) + /:id/foto [Propuesta].
// authenticate se aplica al montar el router (app.js). Las rutas /me van antes de /:id.
const { Router } = require('express');
const controller = require('../controllers/usuarios.controller');
const esquemas = require('../utils/validadores/usuarios.validador');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const { subirFoto } = require('../middleware/upload');

const router = Router();

// GET /api/v1/usuarios/me — HU-11 · RF-USR-15
router.get('/me', authorize('perfil.ver'), controller.misDatos);

// GET /api/v1/usuarios/me/vehiculos — HU-28 · RF-VEH-12 (spec 005)
router.get('/me/vehiculos', authorize('perfil.ver'), require('../modules/vehiculos/vehiculos.controller').misVehiculos);

// GET /api/v1/usuarios/me/facturas — HU-43 · RF-FAC-16 (spec 009)
router.get(
  '/me/facturas',
  authorize('perfil.ver'),
  validate({ query: require('../modules/facturas/facturas.validator').listar }),
  require('../modules/facturas/facturas.controller').misFacturas
);

// GET /api/v1/usuarios/me/membresias — HU-48 · RF-MEM-09, RF-MEM-10 (spec 010)
router.get('/me/membresias', authorize('perfil.ver'), require('../modules/membresias/membresias.controller').mias);

// GET /api/v1/usuarios/me/reservas — HU-53 (spec 012)
router.get(
  '/me/reservas',
  authorize('perfil.ver'),
  validate({ query: require('../modules/reservas/reservas.validator').mias }),
  require('../modules/reservas/reservas.controller').mias
);

// GET /api/v1/usuarios/me/notificaciones — HU-62 · RF-MON-08 (spec 014)
router.get(
  '/me/notificaciones',
  authorize('notificaciones.ver'),
  validate({ query: require('../modules/notificaciones/notificaciones.validator').listar }),
  require('../modules/notificaciones/notificaciones.controller').mias
);

// PUT /api/v1/usuarios/me — HU-11 · RF-USR-15, RF-USR-16, RF-USR-17
router.put(
  '/me',
  authorize('perfil.editar'),
  subirFoto,
  validate({ body: esquemas.perfilEntrada }),
  controller.actualizarMisDatos
);

// POST /api/v1/usuarios — HU-07 · RF-USR-01..05
router.post('/', authorize('usuarios.crear'), subirFoto, validate({ body: esquemas.usuarioEntrada }), controller.crear);

// GET /api/v1/usuarios?page&limit&q&rol&estado — HU-08 · RF-USR-06, RF-USR-08
router.get('/', authorize('usuarios.ver'), validate({ query: esquemas.listar }), controller.listar);

// GET /api/v1/usuarios/:id — HU-08 · RF-USR-07
router.get('/:id', authorize('usuarios.ver'), validate({ params: esquemas.params }), controller.obtener);

// GET /api/v1/usuarios/:id/foto — [Propuesta] RNF-PRI-03 (alcance verificado en el servicio)
router.get('/:id/foto', validate({ params: esquemas.params }), controller.foto);

// PUT /api/v1/usuarios/:id — HU-09 · RF-USR-09, RF-USR-10, RF-USR-11
router.put(
  '/:id',
  authorize('usuarios.editar'),
  subirFoto,
  validate({ params: esquemas.params, body: esquemas.usuarioEdicion }),
  controller.actualizar
);

// PATCH /api/v1/usuarios/:id/estado — HU-10 · RF-USR-12, RF-USR-13, RF-USR-14
router.patch(
  '/:id/estado',
  authorize('usuarios.cambiar_estado'),
  validate({ params: esquemas.params, body: esquemas.cambioEstado }),
  controller.cambiarEstado
);

module.exports = router;
