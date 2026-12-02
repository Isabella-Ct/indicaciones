// Traduce HTTP ↔ servicio de reportes (sin SQL ni reglas de negocio). Cada reporte se entrega en JSON (sobre { ok }),
// CSV o PDF según `formato` (research R-01): la exportación usa las mismas columnas y filas.
const servicio = require('../services/reportes.service');
const { ok } = require('../utils/respuesta');
const { aCsv, enviarCsv } = require('../utils/csv');
const { generarPdfReporte } = require('../utils/pdf-reportes');

/** Nombre del archivo: reporte-<nombre>[-<desde>-<hasta>]. */
const nombreArchivo = (nombre, reporte) => ['reporte', nombre, reporte.periodo?.desde, reporte.periodo?.hasta].filter(Boolean).join('-').replace(/[^\w-]/g, '');

/** Controlador de un reporte del servicio. */
const responder = (nombre, generar) => async (req, res) => {
  const { formato } = req.validado.query;
  const exportar = formato === 'csv' || formato === 'pdf';
  const reporte = await generar(req.validado.query, { exportar });
  if (formato === 'csv') {
    const columnas = reporte.columnas.map((c) => ({ titulo: c.titulo, valor: (fila) => fila[c.clave] }));
    return enviarCsv(res, nombreArchivo(nombre, reporte), aCsv(columnas, reporte.filas));
  }
  if (formato === 'pdf') {
    const pdf = await generarPdfReporte(reporte);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${nombreArchivo(nombre, reporte)}.pdf"`, 'Cache-Control': 'no-store' });
    return res.send(pdf);
  }
  const { meta, ...datos } = reporte;
  return ok(res, datos, meta);
};

module.exports = {
  usuarios: responder('usuarios', servicio.usuarios),
  vehiculos: responder('vehiculos', servicio.vehiculos),
  entradas: responder('entradas', servicio.entradas),
  salidas: responder('salidas', servicio.salidas),
  incidencias: responder('incidencias', servicio.incidencias),
  restringidos: responder('restringidos', servicio.restringidos),
  ocupacionDiaria: responder('ocupacion-diaria', servicio.ocupacionDiaria),
  celdasTop: responder('celdas-top', servicio.celdasTop),
  vehiculosTop: responder('vehiculos-top', servicio.vehiculosTop),
  horasPico: responder('horas-pico', servicio.horasPico),
  ingresos: responder('ingresos', servicio.ingresos),
  indicadores: async (req, res) => ok(res, await servicio.indicadores(req.validado.query)),
};
