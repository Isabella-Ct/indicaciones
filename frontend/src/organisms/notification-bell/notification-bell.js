/**
 * Organismo · organism-notification-bell (maqueta; spec 014, RF-MON-05, RF-MON-08): botón con el número de no leídas
 * y panel con las más recientes. El marcado está en el encabezado de cada página (botón, .js-contador, panel con
 * .js-lista y .js-vacio) y cada elemento se copia del <template id="tpl-campana-item">. No llama a la API: la página
 * le pasa `cargar` (devuelve { noLeidas, items }) y `abrir` (al elegir un elemento).
 */
import { clonar } from '../../utils/plantillas.js';
import { formatearFechaHora } from '../../utils/formato.js';

/**
 * @param {HTMLElement} raiz .organism-notification-bell
 * @param {{ cargar: () => Promise<{ noLeidas: number, items: Array<{ id: number, titulo: string, texto: string,
 *           fecha: string, noLeida: boolean }> }>, abrir: (item: object) => Promise<void>,
 *           etiqueta: (n: number) => string }} opciones
 */
export function conectarCampana(raiz, { cargar, abrir, etiqueta }) {
  const boton = raiz.querySelector('button');
  const panel = raiz.querySelector('.organism-notification-bell-panel');
  const contador = raiz.querySelector('.js-contador');
  const lista = raiz.querySelector('.js-lista');
  const vacio = raiz.querySelector('.js-vacio');

  function abrirPanel(abierto) {
    panel.classList.toggle('hidden', !abierto);
    boton.setAttribute('aria-expanded', String(abierto));
  }

  function pintar({ noLeidas, items }) {
    contador.textContent = noLeidas > 99 ? '99+' : String(noLeidas);
    contador.classList.toggle('hidden', noLeidas === 0);
    boton.setAttribute('aria-label', etiqueta(noLeidas));
    lista.replaceChildren(
      ...items.map((item) => {
        const li = clonar('tpl-campana-item');
        const elemento = li.querySelector('button');
        elemento.dataset.id = String(item.id);
        elemento.classList.toggle('is-unread', item.noLeida);
        li.querySelector('.js-titulo').textContent = item.titulo;
        li.querySelector('.js-texto').textContent = item.texto;
        li.querySelector('.js-fecha').textContent = formatearFechaHora(item.fecha);
        elemento.addEventListener('click', async () => {
          abrirPanel(false);
          await abrir(item);
          refrescar();
        });
        return li;
      })
    );
    vacio.classList.toggle('hidden', items.length > 0);
  }

  async function refrescar() {
    try {
      pintar(await cargar());
    } catch {
      // Sin red o sin sesión: el contador se queda como estaba y la próxima vuelta lo intenta de nuevo.
    }
  }

  boton.addEventListener('click', () => {
    const abierto = panel.classList.contains('hidden');
    abrirPanel(abierto);
    if (abierto) refrescar();
  });
  raiz.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.classList.contains('hidden')) {
      abrirPanel(false);
      boton.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!raiz.contains(e.target)) abrirPanel(false);
  });
  raiz.classList.remove('hidden');
  return { refrescar };
}
