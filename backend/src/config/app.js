// Configura Express: seguridad, parsers, API /api/v1, estáticos del frontend y errores (SRS 2.1:
// un solo servidor expone la API y sirve el frontend).
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./env');
const { errorHandler } = require('../middleware/errorHandler');
const { noEncontrado } = require('../middleware/notFound');

const CARPETA_FRONTEND = path.join(__dirname, '..', '..', '..', 'frontend');

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  if (env.TRUST_PROXY > 0) app.set('trust proxy', env.TRUST_PROXY);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          // En local se sirve por http: no forzar https (RNF-SEG-01 aplica en producción).
          upgradeInsecureRequests: env.NODE_ENV === 'production' ? [] : null,
        },
      },
    })
  );
  // CORS solo si el frontend se sirve desde otro origen (constitución §III).
  if (env.CORS_ORIGIN) {
    app.use(
      '/api',
      cors({
        origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
        allowedHeaders: ['Content-Type', 'Authorization'],
      })
    );
  }
  app.use(express.json({ limit: '100kb' }));

  // ---------- API ----------
  app.use('/api/v1', require('../routes'));
  app.use('/api', noEncontrado);

  // ---------- Frontend estático ----------
  app.use(express.static(CARPETA_FRONTEND, { index: 'index.html', extensions: ['html'] }));

  app.use(noEncontrado);
  app.use(errorHandler);
  return app;
}

module.exports = { crearApp };
