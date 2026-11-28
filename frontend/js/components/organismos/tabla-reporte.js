/**
 * Organismo · organism-log-table (variante reporte, spec 015): tabla cuyas columnas vienen del reporte
 * ({ columnas: [{ clave, titulo }], filas }). El marcado está en la página (table con thead > tr, tbody, caption y el
 * estado vacío .molecule-empty-state); los encabezados, filas y celdas se copian de los <template> tpl-reporte-th,
 * tpl-reporte-tr y tpl-reporte-td. No llama a la API.
 */
import { clonar } from '../../utils/plantillas.js';

/** Texto de una celda: números con separador de miles; vacío como «—». */
function texto(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'number') return valor.toLocaleString('es-CO');
  return String(valor);
}

/**
 * @param {HTMLElement} raiz contenedor con table, caption, thead tr, tbody y .molecule-empty-state
 * @param {{ titulo: string, columnas: Array<{ clave: string, titulo: string }>, filas: object[] }} reporte
 */
export function pintarReporte(raiz, { titulo, columnas, filas }) {
  raiz.querySelector('caption').textContent = titulo;
  raiz.querySelector('thead tr').replaceChildren(
    ...columnas.map((c) => {
      const th = clonar('tpl-reporte-th');
      th.textContent = c.titulo;
      return th;
    })
  );
  raiz.querySelector('tbody').replaceChildren(
    ...filas.map((fila) => {
      const tr = clonar('tpl-reporte-tr');
      tr.replaceChildren(
        ...columnas.map((c) => {
          const td = clonar('tpl-reporte-td');
          td.textContent = texto(fila[c.clave]);
          return td;
        })
      );
      return tr;
    })
  );
  raiz.querySelector('.molecule-empty-state').classList.toggle('hidden', filas.length > 0);
  raiz.querySelector('table').classList.toggle('hidden', filas.length === 0);
  raiz.classList.remove('hidden');
}
