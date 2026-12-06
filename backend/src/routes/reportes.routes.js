// /api/v1/reportes y /api/v1/indicadores — SRS Apéndice B.1 §4.15 (spec 015-reportes-indicadores). authenticate se
// aplica al montar los routers en app.js. Con `formato=csv|pdf` se exige además reportes.exportar (RF-REP-05).
const { Router } = require('express');
const controller = require('../controllers/reportes.controller');
const esquemas = require('../utils/validadores/reportes.validador');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');

/** RF-REP-05: exportar a archivo exige `reportes.exportar` (después de validar el formato). */
const exigeExportar = (req, res, next) => {
  const { formato } = req.validado.query;
  if (formato === 'json') return next();
  return authorize('reportes.exportar')(req, res, next);
};

const reportesRouter = Router();
const ver = authorize('reportes.ver');
const reporte = (ruta, esquema, accion) => reportesRouter.get(ruta, ver, validate({ query: esquema }), exigeExportar, accion);

// HU-63 · RF-REP-01..05
reporte('/usuarios', esquemas.simple, controller.usuarios);
reporte('/vehiculos', esquemas.simple, controller.vehiculos);
reporte('/entradas', esquemas.rango, controller.entradas);
reporte('/salidas', esquemas.rango, controller.salidas);
reporte('/incidencias', esquemas.rango, controller.incidencias);
// HU-64 · RF-REP-06..09
reporte('/restringidos', esquemas.unDia, controller.restringidos);
reporte('/ocupacion-diaria', esquemas.unDia, controller.ocupacionDiaria);
reporte('/celdas-top', esquemas.rango, controller.celdasTop);
reporte('/vehiculos-top', esquemas.rango, controller.vehiculosTop);
reporte('/horas-pico', esquemas.rangoHorasPico, controller.horasPico);
// HU-65 · RF-REP-10..12
reporte('/ingresos', esquemas.rango, controller.ingresos);

const indicadoresRouter = Router();
// GET /api/v1/indicadores?periodo — HU-66 · RF-REP-13, RF-REP-14
indicadoresRouter.get('/', authorize('indicadores.ver'), validate({ query: esquemas.indicadores }), controller.indicadores);

module.exports = { reportesRouter, indicadoresRouter };
