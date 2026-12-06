/**
 * Molécula · organism-heatmap de la maqueta (spec 015, RF-REP-09): ocupación promedio por día de la semana y hora
 * (7 × 24). La intensidad (heat-0 … heat-3) es relativa al máximo del periodo. El marcado base está en la página
 * (.organism-heatmap-grid); las etiquetas y celdas se copian de tpl-calor-etiqueta y tpl-calor-celda. No llama a la API.
 */
import { clonar } from '../../utils/plantillas.js';

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const NOMBRES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** 0 si no hubo vehículos; 1 a 3 según la proporción del máximo. */
const nivel = (promedio, maximo) =>
  promedio <= 0 || maximo <= 0 ? 0 : Math.min(3, Math.ceil((promedio / maximo) * 3));

function etiqueta(texto, clase) {
  const nodo = clonar('tpl-calor-etiqueta');
  nodo.textContent = texto;
  nodo.classList.add(clase);
  return nodo;
}

/**
 * @param {HTMLElement} raiz .organism-heatmap
 * @param {Array<{ diaSemana: number, hora: number, promedio: number, porcentaje: number }>} calor
 */
export function ponerMapaCalor(raiz, calor) {
  const maximo = Math.max(0, ...calor.map((c) => c.promedio));
  const nodos = [etiqueta('', 'organism-heatmap-col')];
  for (let h = 0; h < 24; h += 1)
    nodos.push(etiqueta(h % 3 === 0 ? String(h).padStart(2, '0') : '', 'organism-heatmap-col'));
  DIAS.forEach((dia, i) => {
    nodos.push(etiqueta(dia, 'organism-heatmap-row'));
    for (let h = 0; h < 24; h += 1) {
      const c = calor.find((x) => x.diaSemana === i + 1 && x.hora === h) ?? {
        promedio: 0,
        porcentaje: 0,
      };
      const celda = clonar('tpl-calor-celda');
      celda.classList.add(`organism-heatmap-heat-${nivel(c.promedio, maximo)}`);
      celda.setAttribute(
        'aria-label',
        `${NOMBRES[i]} a las ${String(h).padStart(2, '0')}:00: ${c.promedio} vehículos en promedio (${c.porcentaje} %)`
      );
      nodos.push(celda);
    }
  });
  raiz.querySelector('.organism-heatmap-grid').replaceChildren(...nodos);
  raiz.classList.remove('hidden');
}
