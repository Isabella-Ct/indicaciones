// GET /api/v1/disponibilidad — HU-24 · RF-CLD-22, RF-CLD-23. Público (RNF-SEG-03), sin caché.
const { Router } = require('express');
const controller = require('../controllers/disponibilidad.controller');
const { validate } = require('../middleware/validate');
const { consulta } = require('../utils/validadores/disponibilidad.validador');

const router = Router();

router.get('/', validate({ query: consulta }), controller.consultar);

module.exports = router;
