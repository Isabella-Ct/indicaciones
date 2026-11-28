// PDF de un reporte (spec 015, research R-01; RF-REP-05, RF-REP-12): tabla en A4 horizontal con pdfkit, con el
// título, el periodo, el resumen y una fila por registro; salta de página y repite el encabezado. Fuentes estándar
// (Helvetica), así no depende de las fuentes del sistema.
const PDFDocument = require('pdfkit');

const MARGEN = 30;
const ALTO_FILA = 16;
const COLOR = { asfalto: '#1e2023', amarillo: '#ffc400', linea: '#c9ccd0' };

/** Texto de una celda, recortado al ancho disponible. */
function ajustar(doc, valor, ancho) {
  let texto = valor === null || valor === undefined ? '' : String(valor);
  while (texto.length > 1 && doc.widthOfString(texto) > ancho - 6) texto = texto.slice(0, -2);
  return texto.length < String(valor ?? '').length ? `${texto.slice(0, -1)}…` : texto;
}

/** Resumen plano «clave: valor» (solo valores simples). */
function resumenPlano(resumen = {}) {
  return Object.entries(resumen)
    .filter(([, v]) => typeof v !== 'object')
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');
}

/**
 * @param {{ titulo: string, periodo?: { desde: string, hasta: string }, columnas: Array<{ clave: string, titulo: string }>,
 *           filas: object[], resumen?: object }} reporte
 * @returns {Promise<Buffer>}
 */
function generarPdfReporte(reporte) {
  return new Promise((resolver, rechazar) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: MARGEN, info: { Title: `PARKO · ${reporte.titulo}`, Author: 'PARKO' } });
    const partes = [];
    doc.on('data', (p) => partes.push(p));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rechazar);

    const ancho = doc.page.width - MARGEN * 2;
    const anchoColumna = ancho / reporte.columnas.length;

    const encabezado = () => {
      const y = doc.y;
      doc.rect(MARGEN, y, ancho, ALTO_FILA).fill(COLOR.asfalto);
      doc.fillColor(COLOR.amarillo).font('Helvetica-Bold').fontSize(8);
      reporte.columnas.forEach((c, i) => doc.text(ajustar(doc, c.titulo, anchoColumna), MARGEN + i * anchoColumna + 3, y + 4, { width: anchoColumna - 6, lineBreak: false }));
      doc.fillColor('black');
      doc.y = y + ALTO_FILA;
    };

    doc.font('Helvetica-Bold').fontSize(16).text('PARKO', { continued: true }).font('Helvetica').text(`  ·  ${reporte.titulo}`);
    if (reporte.periodo) doc.fontSize(9).text(`Periodo: ${reporte.periodo.desde} a ${reporte.periodo.hasta}`);
    const resumen = resumenPlano(reporte.resumen);
    if (resumen) doc.fontSize(9).text(resumen);
    doc.moveDown(0.6);

    if (!reporte.filas.length) {
      doc.fontSize(10).text('Sin datos para el periodo.');
    } else {
      encabezado();
      doc.font('Helvetica').fontSize(8);
      reporte.filas.forEach((fila, n) => {
        if (doc.y + ALTO_FILA > doc.page.height - MARGEN) {
          doc.addPage();
          encabezado();
          doc.font('Helvetica').fontSize(8);
        }
        const y = doc.y;
        if (n % 2 === 1) doc.rect(MARGEN, y, ancho, ALTO_FILA).fill('#f1f2f3').fillColor('black');
        reporte.columnas.forEach((c, i) => doc.text(ajustar(doc, fila[c.clave], anchoColumna), MARGEN + i * anchoColumna + 3, y + 4, { width: anchoColumna - 6, lineBreak: false }));
        doc.moveTo(MARGEN, y + ALTO_FILA).lineTo(MARGEN + ancho, y + ALTO_FILA).strokeColor(COLOR.linea).lineWidth(0.5).stroke();
        doc.y = y + ALTO_FILA;
      });
    }
    doc.end();
  });
}

module.exports = { generarPdfReporte };
