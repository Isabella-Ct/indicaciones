// Página (común a todas las internas) · campanas del encabezado (spec 014: HU-60, HU-62). La plantilla del marco no
// llama a la API, así que cada página carga además este módulo, que conecta el organismo campana con los servicios
// de alertas (Administrador) y notificaciones (todos) y refresca el contador cada minuto.
import { listarAlertas, marcarAlertaLeida } from '../../services/alertas.service.js';
import {
  misNotificaciones,
  marcarNotificacionLeida,
} from '../../services/notificaciones.service.js';
import { conectarCampana } from '../../organisms/notification-bell/notification-bell.js';
import { consultarCada } from '../../utils/consulta-periodica.js';
import { leerSesion, tienePermiso } from '../../utils/sesion.js';
import { $ } from '../../utils/dom.js';

const CADA_MS = 60 * 1000;
const RECIENTES = 5;

/** Nombre corto de cada tipo de alerta (RF-MON-04). */
export const TIPOS_ALERTA = {
  pico_y_placa: 'Pico y placa',
  incidencia: 'Incidencia',
  ocupacion_alta: 'Ocupación alta',
  permanencia_larga: 'Más de 24 horas',
  sin_tarifa: 'Sin tarifa',
  lectura_dudosa: 'Lectura dudosa',
};

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

if (leerSesion()) {
  if (tienePermiso('alertas.ver') && $('campana-alertas')) {
    const campana = conectarCampana($('campana-alertas'), {
      etiqueta: (n) => `Alertas: ${plural(n, 'sin leer', 'sin leer')}`,
      async cargar() {
        const { data, meta } = await listarAlertas({ leida: 'false', limit: RECIENTES });
        return {
          noLeidas: meta.noLeidas,
          items: data.map((a) => ({
            id: a.idAlerta,
            titulo: TIPOS_ALERTA[a.tipo] ?? a.tipo,
            texto: a.mensaje,
            fecha: a.fecha,
            noLeida: !a.leida,
            enlace: a.enlace,
          })),
        };
      },
      // HU-60 E3: la alerta queda leída y lleva al registro relacionado.
      async abrir(item) {
        await marcarAlertaLeida(item.id).catch(() => {});
        if (item.enlace) location.assign(item.enlace);
      },
    });
    consultarCada(campana.refrescar, CADA_MS);
  }
  if (tienePermiso('notificaciones.ver') && $('campana-notificaciones')) {
    const campana = conectarCampana($('campana-notificaciones'), {
      etiqueta: (n) => `Notificaciones: ${plural(n, 'sin leer', 'sin leer')}`,
      async cargar() {
        const { data, meta } = await misNotificaciones({ limit: RECIENTES });
        return {
          noLeidas: meta.noLeidas,
          items: data.map((n) => ({
            id: n.idNotificacion,
            titulo: n.titulo,
            texto: n.mensaje,
            fecha: n.fecha,
            noLeida: !n.leida,
          })),
        };
      },
      // HU-62 E2: al abrirla queda leída; se ve completa en la página Notificaciones.
      async abrir(item) {
        if (tienePermiso('notificaciones.editar'))
          await marcarNotificacionLeida(item.id).catch(() => {});
        location.assign('/notificaciones.html');
      },
    });
    consultarCada(campana.refrescar, CADA_MS);
  }
}
