// Página · Inicio › Tablero del administrador (HU-66): ocupación actual por tipo, membresías activas e incidencias
// abiertas («ahora») y, para el periodo elegido, entradas, salidas, estadía promedio e ingresos (con los de hoy y del
// mes). Se refresca cada minuto; sin datos, todo en 0.
import { obtenerIndicadores } from '../services/reportes.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { ponerKpi } from '../molecules/kpi/kpi.js';
import { consultarCada } from '../utils/consulta-periodica.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { $ } from '../utils/dom.js';
import { formatearCOP, formatearDuracion } from '../utils/formato.js';

const marco = montarMarco({ permiso: 'indicadores.ver', alSalir: cerrarSesion });

const NOMBRE_PERIODO = {
  hoy: 'hoy',
  semana: 'esta semana',
  mes: 'mes actual',
  mes_anterior: 'mes anterior',
};
const fecha = (dia) => dia.split('-').reverse().join('/');

async function cargar() {
  try {
    const i = await obtenerIndicadores($('tablero-selector').value);
    const rango =
      i.periodo.desde === i.periodo.hasta
        ? fecha(i.periodo.desde)
        : `${fecha(i.periodo.desde)} a ${fecha(i.periodo.hasta)}`;
    $('tablero-periodo').textContent = `${NOMBRE_PERIODO[i.periodo.clave]} (${rango})`;
    for (const o of i.ocupacionActual) {
      ponerKpi($(o.tipo === 'moto' ? 'kpi-motos' : 'kpi-carros'), {
        valor: `${o.porcentaje} %`,
        nota: `${o.ocupadas} de ${o.total} celdas`,
        medidor: o.porcentaje,
      });
    }
    ponerKpi($('kpi-membresias'), { valor: String(i.membresiasActivas), nota: 'vigentes' });
    ponerKpi($('kpi-incidencias'), { valor: String(i.incidenciasAbiertas), nota: 'sin cerrar' });
    ponerKpi($('kpi-entradas'), { valor: String(i.entradas), nota: 'sin anuladas' });
    ponerKpi($('kpi-salidas'), { valor: String(i.salidas), nota: 'vehículos que salieron' });
    ponerKpi($('kpi-estadia'), {
      valor: formatearDuracion(i.tiempoPromedioMinutos),
      nota: 'de las salidas del periodo',
    });
    ponerKpi($('kpi-ingresos'), {
      valor: formatearCOP(i.ingresos),
      nota: 'facturas emitidas',
      destacado: true,
    });
    ponerKpi($('kpi-ingresos-hoy'), {
      valor: formatearCOP(i.ingresosHoy),
      nota: 'facturas de hoy',
    });
    ponerKpi($('kpi-ingresos-mes'), {
      valor: formatearCOP(i.ingresosMes),
      nota: 'facturas del mes en curso',
    });
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
  }
}

$('tablero-selector').addEventListener('change', cargar);

if (marco?.permitido) consultarCada(cargar, 60 * 1000);
