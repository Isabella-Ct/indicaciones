// /api/v1/festivos — [Propuesta] spec 016-festivos-pico-placa (rúbrica: consumo de la API externa Nager.Date; TBD-03).
// authenticate se aplica al montar el router en app.js. Usa los permisos de pico y placa de la spec 006.
const { Router } = require('express');
const controller = require('../controllers/festivos.controller');
const esquemas = require('../utils/validadores/festivos.validador');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');

const router = Router();

// GET /api/v1/festivos?anio&page&limit — HU-69
router.get('/', authorize('restricciones.ver'), validate({ query: esquemas.listar }), controller.listar);

// POST /api/v1/festivos/sincronizacion — HU-67 (Nager.Date; 502/503/504 si la API externa falla)
router.post('/sincronizacion', authorize('restricciones.crear'), validate({ body: esquemas.sincronizacion }), controller.sincronizar);

// POST /api/v1/festivos — HU-69 (día manual sin pico y placa)
router.post('/', authorize('restricciones.crear'), validate({ body: esquemas.festivo }), controller.crear);

// PATCH /api/v1/festivos/:id/estado — HU-69
router.patch('/:id/estado', authorize('restricciones.cambiar_estado'), validate({ params: esquemas.params, body: esquemas.cambioEstado }), controller.cambiarEstado);

module.exports = router;
