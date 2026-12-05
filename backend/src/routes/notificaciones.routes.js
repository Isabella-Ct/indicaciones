// /api/v1/notificaciones — SRS Apéndice B.1 §4.14 (spec 014-monitoreo-alertas, HU-62). authenticate se aplica al
// montar el router en app.js. GET /usuarios/me/notificaciones vive en usuarios.routes.js; el envío y los reintentos son
// un servicio interno (HU-61).
const { Router } = require('express');
const controller = require('../controllers/notificaciones.controller');
const esquemas = require('../utils/validadores/notificaciones.validador');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');

const router = Router();

// PATCH /api/v1/notificaciones/:id/lectura — HU-62 · RF-MON-08 (solo las propias)
router.patch('/:id/lectura', authorize('notificaciones.editar'), validate({ params: esquemas.params }), controller.marcarLeida);

module.exports = router;
