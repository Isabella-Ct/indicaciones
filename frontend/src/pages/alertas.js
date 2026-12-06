// Página · Alertas (HU-60): bandeja del Administrador, la más reciente primero, con filtro de leídas y tipo; abrir
// lleva al registro relacionado y la marca leída.
import { listarAlertas, marcarAlertaLeida } from '../services/alertas.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { conectarTabla } from '../organisms/data-table/data-table.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { ponerChip } from '../atoms/status-chip/status-chip.js';
import { tienePermiso } from '../utils/sesion.js';
import { $ } from '../utils/dom.js';
import { formatearFechaHora } from '../utils/formato.js';
import { TIPOS_ALERTA } from './comun/campanas.js';

const marco = montarMarco({ permiso: 'alertas.ver', alSalir: cerrarSesion });

const puedeMarcar = tienePermiso('alertas.editar');
/** Estado de la página: página y filtros. */
const estado = { page: 1, filtros: { leida: 'false', tipo: '' } };

async function marcar(a, irAlEnlace) {
  try {
    if (puedeMarcar && !a.leida) await marcarAlertaLeida(a.idAlerta);
    if (irAlEnlace && a.enlace) return location.assign(a.enlace);
    cargar();
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
  }
}

const tabla = conectarTabla($('tabla-alertas'), {
  plantilla: 'tpl-alerta',
  idDe: (a) => a.idAlerta,
  onPagina: (pagina) => cargar(pagina),
  rellenar(fila, a) {
    fila.querySelector('.js-fecha').textContent = formatearFechaHora(a.fecha);
    fila.querySelector('.js-tipo').textContent = TIPOS_ALERTA[a.tipo] ?? a.tipo;
    fila.querySelector('.js-mensaje').textContent = a.mensaje;
    ponerChip(
      fila.querySelector('.js-estado'),
      a.leida ? 'Leída' : 'Sin leer',
      a.leida ? 'neutral' : 'reserved'
    );
    const abrir = fila.querySelector('.js-abrir');
    abrir.classList.toggle('hidden', !a.enlace);
    abrir.setAttribute('aria-label', `Abrir el registro de la alerta: ${a.mensaje}`);
    abrir.addEventListener('click', () => marcar(a, true));
    const leida = fila.querySelector('.js-leida');
    leida.classList.toggle('hidden', a.leida || !puedeMarcar);
    leida.addEventListener('click', () => marcar(a, false));
  },
});

async function cargar(page = estado.page) {
  estado.page = page;
  tabla.cargando(true);
  try {
    const { data, meta } = await listarAlertas({
      leida: estado.filtros.leida || undefined,
      tipo: estado.filtros.tipo || undefined,
      page,
    });
    $('alertas-no-leidas').textContent = String(meta.noLeidas);
    tabla.pintar(data, meta);
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
    tabla.pintar([]);
  } finally {
    tabla.cargando(false);
  }
}

$('filtro-leida').value = estado.filtros.leida;
for (const [id, clave] of [
  ['filtro-leida', 'leida'],
  ['filtro-tipo', 'tipo'],
]) {
  $(id).addEventListener('change', (e) => {
    estado.filtros[clave] = e.target.value;
    cargar(1);
  });
}

if (marco?.permitido) cargar(1);
