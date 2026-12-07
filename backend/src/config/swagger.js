// Documentación interactiva de la API con Swagger UI (swagger-ui-express; justificada en el Complexity Tracking de
// specs/008-tarifas/plan.md). Muestra el contrato de la spec 008 Tarifas tal como está en
// specs/008-tarifas/contracts/openapi.yaml: no se duplica la documentación, el navegador lee el YAML.
//   GET /api-docs/tarifas/              → Swagger UI («Try it out» llama a la API real en /api/v1)
//   GET /api-docs/tarifas/openapi.yaml  → el contrato
const path = require('node:path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');

const CONTRATO_TARIFAS = path.join(
  __dirname,
  '..',
  '..',
  '..',
  'specs',
  '008-tarifas',
  'contracts',
  'openapi.yaml'
);

// Swagger UI pinta con estilos en línea: en /api-docs se permite 'unsafe-inline' solo para estilos. Los scripts
// siguen siendo solo del mismo origen y las peticiones van solo a esta API.
const CSP_DOCUMENTACION = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
].join('; ');

function montarSwagger(app) {
  const router = express.Router();
  router.use((_req, res, next) => {
    res.setHeader('Content-Security-Policy', CSP_DOCUMENTACION);
    next();
  });
  router.get('/tarifas/openapi.yaml', (_req, res) =>
    res.type('application/yaml').sendFile(CONTRATO_TARIFAS)
  );

  const opciones = {
    customSiteTitle: 'PARKO · API Tarifas (Swagger)',
    swaggerOptions: {
      url: '/api-docs/tarifas/openapi.yaml',
      persistAuthorization: true, // el token pegado en «Authorize» sobrevive a recargar la página
      validatorUrl: null, // sin llamadas a validator.swagger.io
      displayRequestDuration: true,
    },
  };
  router.use('/tarifas', swaggerUi.serveFiles(null, opciones), swaggerUi.setup(null, opciones));
  app.use('/api-docs', router);
}

module.exports = { montarSwagger };
