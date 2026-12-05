// /api/v1/lecturas-placa — SRS Apéndice B.1 §4.14 (spec 014-monitoreo-alertas, HU-59).
// - `lecturasIntegracionRouter` (sin sesión, montado antes del grupo protegido): POST / con la clave de integración
//   (RF-MON-01). Cualquier otra petición sigue al router protegido con next('router').
// - `lecturasRouter` (con authenticate al montarlo en app.js): consulta y descarte para el personal.
const { Router } = require('express');
const controller = require('../controllers/lecturas.controller');
const esquemas = require('../utils/validadores/lecturas.validador');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const { autenticarIntegracion } = require('../middleware/apiKey');

const lecturasIntegracionRouter = Router();

// POST /api/v1/lecturas-placa (X-Clave-Integracion) — HU-59 · RF-MON-01, RF-MON-03
lecturasIntegracionRouter.post('/', autenticarIntegracion, validate({ body: esquemas.lectura }), controller.recibir);

const lecturasRouter = Router();

// GET /api/v1/lecturas-placa?puerta&estado&page&limit — HU-59 · RF-MON-02
lecturasRouter.get('/', authorize('lecturas.ver'), validate({ query: esquemas.listar }), controller.listar);

// PATCH /api/v1/lecturas-placa/:id/descarte — [Propuesta] HU-59
lecturasRouter.patch('/:id/descarte', authorize('lecturas.ver'), validate({ params: esquemas.params }), controller.descartar);

module.exports = { lecturasIntegracionRouter, lecturasRouter };
