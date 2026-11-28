// /api/v1/alertas — SRS Apéndice B.1 §4.14 (spec 014-monitoreo-alertas, HU-60). authenticate se aplica al montar el
// router en app.js. Las alertas las generan los demás módulos (alertas.service.crear).
const { Router } = require('express');
const controller = require('./alertas.controller');
const esquemas = require('./alertas.validator');
const { authorize } = require('../../middlewares/authorize');
const { validate } = require('../../middlewares/validate');

const router = Router();

// GET /api/v1/alertas?leida&tipo&page&limit — HU-60 · RF-MON-04, RF-MON-05
router.get('/', authorize('alertas.ver'), validate({ query: esquemas.listar }), controller.listar);

// PATCH /api/v1/alertas/:id/lectura — HU-60 · RF-MON-05
router.patch('/:id/lectura', authorize('alertas.editar'), validate({ params: esquemas.params }), controller.marcarLeida);

module.exports = router;
