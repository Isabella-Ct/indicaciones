// Configura Express: seguridad, parsers, API /api/v1, estáticos del frontend y errores (SRS 2.1:
// un solo servidor expone la API y sirve el frontend).
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const { authenticate } = require('./middlewares/authenticate');
const { noEncontrado, errorHandler } = require('./middlewares/error-handler');

const saludRoutes = require('./modules/salud/salud.routes');
const authRoutes = require('./modules/auth/auth.routes');

// Frontend (Atomic Design, rúbrica del frontend): las páginas están en frontend/src/pages y se sirven en la raíz
// (/login.html); los componentes, servicios y estilos se sirven desde frontend/ (/src/…, /assets/…).
const CARPETA_FRONTEND = path.join(__dirname, '..', '..', 'frontend');
const CARPETA_PAGINAS = path.join(CARPETA_FRONTEND, 'src', 'pages');

/**
 * Rutas protegidas: cada módulo exporta { ruta, router }. Todas pasan por authenticate
 * (RNF-SEG-03) y cada endpoint declara su permiso con authorize (RNF-SEG-04).
 * Se cargan de forma diferida para que cada spec agregue la suya aquí.
 */
function rutasProtegidas() {
  const { rolesRouter, permisosRouter } = require('./modules/roles/roles.routes');
  return [
    // spec 001-roles-permisos
    { ruta: '/roles', router: rolesRouter },
    { ruta: '/permisos', router: permisosRouter },
    // spec 002-gestion-usuarios
    { ruta: '/usuarios', router: require('./modules/usuarios/usuarios.routes') },
    // spec 004-parqueaderos-celdas
    { ruta: '/parqueaderos', router: require('./modules/parqueaderos/parqueaderos.routes').parqueaderosRouter },
    { ruta: '/puertas', router: require('./modules/parqueaderos/parqueaderos.routes').puertasRouter },
    { ruta: '/celdas', router: require('./modules/celdas/celdas.routes') },
    // spec 005-vehiculos
    { ruta: '/vehiculos', router: require('./modules/vehiculos/vehiculos.routes') },
    // spec 006-pico-y-placa
    { ruta: '/restricciones-placa', router: require('./modules/restricciones/restricciones.routes') },
    // spec 007-control-ingreso-salida
    { ruta: '/movimientos', router: require('./modules/movimientos/movimientos.routes') },
    { ruta: '/tickets', router: require('./modules/tickets/tickets.routes') },
    // spec 008-tarifas (GET ?vigentes=true es público: ver arriba)
    { ruta: '/tarifas', router: require('./modules/tarifas/tarifas.routes').tarifasRouter },
    // spec 009-facturacion-pagos
    { ruta: '/pagos', router: require('./modules/facturas/facturas.routes').pagosRouter },
    { ruta: '/facturas', router: require('./modules/facturas/facturas.routes').facturasRouter },
    { ruta: '/caja', router: require('./modules/caja/caja.routes') },
    // spec 010-membresias
    { ruta: '/planes-membresia', router: require('./modules/planes/planes.routes') },
    { ruta: '/membresias', router: require('./modules/membresias/membresias.routes') },
    // spec 011-descuentos
    { ruta: '/descuentos', router: require('./modules/descuentos/descuentos.routes') },
    // spec 012-reservas
    { ruta: '/reservas', router: require('./modules/reservas/reservas.routes') },
    // spec 013-incidencias
    { ruta: '/incidencias', router: require('./modules/incidencias/incidencias.routes') },
    // spec 014-monitoreo-alertas (POST /lecturas-placa usa la clave de integración: ver arriba)
    { ruta: '/lecturas-placa', router: require('./modules/lecturas/lecturas.routes').lecturasRouter },
    { ruta: '/alertas', router: require('./modules/alertas/alertas.routes') },
    { ruta: '/notificaciones', router: require('./modules/notificaciones/notificaciones.routes') },
    // spec 015-reportes-indicadores
    { ruta: '/reportes', router: require('./modules/reportes/reportes.routes').reportesRouter },
    { ruta: '/indicadores', router: require('./modules/reportes/reportes.routes').indicadoresRouter },
    // spec 016-festivos-pico-placa (API externa Nager.Date)
    { ruta: '/festivos', router: require('./modules/festivos/festivos.routes') },
  ];
}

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
  const api = express.Router();
  // Públicas (RNF-SEG-03)
  api.use('/health', saludRoutes);
  api.use('/auth', authRoutes);
  api.use('/disponibilidad', require('./modules/disponibilidad/disponibilidad.routes'));
  api.use('/tarifas', require('./modules/tarifas/tarifas.routes').tarifasPublicasRouter);
  // Servicio de reconocimiento de placas: clave de integración, no sesión (spec 014, RF-MON-01).
  api.use('/lecturas-placa', require('./modules/lecturas/lecturas.routes').lecturasIntegracionRouter);
  // Protegidas
  for (const { ruta, router } of rutasProtegidas()) api.use(ruta, authenticate, router);
  app.use('/api/v1', api);
  app.use('/api', noEncontrado);

  // ---------- Frontend estático ----------
  // Las páginas (src/pages) quedan en la raíz del sitio; los componentes y estilos se sirven bajo /src y /assets.
  // frontend/docs, README y CAMBIOS no se publican.
  app.use(express.static(CARPETA_PAGINAS, { index: 'index.html', extensions: ['html'] }));
  app.use('/src', express.static(path.join(CARPETA_FRONTEND, 'src'), { index: false }));
  app.use('/assets', express.static(path.join(CARPETA_FRONTEND, 'assets'), { index: false }));

  app.use(noEncontrado);
  app.use(errorHandler);
  return app;
}

module.exports = { crearApp, rutasProtegidas };
