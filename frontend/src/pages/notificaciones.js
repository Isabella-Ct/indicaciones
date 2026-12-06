// Página · Notificaciones (HU-62): las del usuario de la sesión, la más reciente primero, con el número de no leídas
// y la opción de marcarlas como leídas.
import { misNotificaciones, marcarNotificacionLeida } from '../services/notificaciones.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { conectarTabla } from '../organisms/data-table/data-table.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { ponerChip } from '../atoms/status-chip/status-chip.js';
import { tienePermiso } from '../utils/sesion.js';
import { $ } from '../utils/dom.js';
import { formatearFechaHora } from '../utils/formato.js';

const marco = montarMarco({ permiso: 'notificaciones.ver', alSalir: cerrarSesion });

const puedeMarcar = tienePermiso('notificaciones.editar');
/** Estado de la página: página y filtro. */
const estado = { page: 1, leida: '' };

const tabla = conectarTabla($('tabla-notificaciones'), {
  plantilla: 'tpl-notificacion',
  idDe: (n) => n.idNotificacion,
  onPagina: (pagina) => cargar(pagina),
  rellenar(fila, n) {
    fila.querySelector('.js-fecha').textContent = formatearFechaHora(n.fecha);
    fila.querySelector('.js-titulo').textContent = n.titulo;
    fila.querySelector('.js-mensaje').textContent = n.mensaje;
    ponerChip(
      fila.querySelector('.js-estado'),
      n.leida ? 'Leída' : 'Sin leer',
      n.leida ? 'neutral' : 'reserved'
    );
    const boton = fila.querySelector('.js-leida');
    boton.classList.toggle('hidden', n.leida || !puedeMarcar);
    boton.setAttribute('aria-label', `Marcar como leída: ${n.titulo}`);
    boton.addEventListener('click', async () => {
      try {
        await marcarNotificacionLeida(n.idNotificacion);
        cargar();
      } catch (error) {
        if (error.status !== 401) mostrarAviso(error.message, 'error');
      }
    });
  },
});

async function cargar(page = estado.page) {
  estado.page = page;
  tabla.cargando(true);
  try {
    const { data, meta } = await misNotificaciones({ leida: estado.leida || undefined, page });
    $('notificaciones-no-leidas').textContent = String(meta.noLeidas);
    tabla.pintar(data, meta);
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
    tabla.pintar([]);
  } finally {
    tabla.cargando(false);
  }
}

$('filtro-leida').addEventListener('change', (e) => {
  estado.leida = e.target.value;
  cargar(1);
});

if (marco?.permitido) cargar(1);
