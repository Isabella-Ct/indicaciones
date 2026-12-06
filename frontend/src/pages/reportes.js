// Página · Reportes (HU-63, HU-64, HU-65): elegir el reporte (operativos, ocupación y uso, financiero), su periodo y
// generarlo; el resultado (resumen, tabla de columnas dinámicas, tabla de calor o detalle adicional) y la descarga en
// CSV o PDF (solo con reportes.exportar).
import { generarReporte, descargarReporte } from '../services/reportes.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { pintarReporte } from '../organisms/tabla-reporte/tabla-reporte.js';
import { ponerMapaCalor } from '../organisms/heatmap/heatmap.js';
import { marcarCampo, limpiarErrores, pintarErroresApi } from '../molecules/field/field.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { botonCargando } from '../atoms/button/button.js';
import { tienePermiso } from '../utils/sesion.js';
import { $, mostrar } from '../utils/dom.js';
import { clonar } from '../utils/plantillas.js';
import { formatearCOP } from '../utils/formato.js';

const marco = montarMarco({ permiso: 'reportes.ver', alSalir: cerrarSesion });

const POR_PAGINA = 50;
/** Filtros de cada reporte: sin periodo, con rango o de un día. */
const FILTRO = {
  usuarios: 'simple',
  vehiculos: 'simple',
  entradas: 'rango',
  salidas: 'rango',
  incidencias: 'rango',
  restringidos: 'dia',
  'ocupacion-diaria': 'dia',
  'celdas-top': 'rango',
  'vehiculos-top': 'rango',
  'horas-pico': 'rango',
  ingresos: 'rango',
};
const PAGINADOS = ['usuarios', 'vehiculos', 'entradas', 'salidas', 'incidencias'];
const ETIQUETAS = {
  total: 'Registros',
  rechazados: 'Intentos rechazados',
  numero: 'Facturas',
  promedio: 'Ticket promedio',
  totalCeldas: 'Celdas',
};
const EN_PESOS = ['promedio'];
/** Estado de la página: el reporte generado y su página. */
const estado = { nombre: null, filtros: null, page: 1 };

/** Fecha de hoy (navegador en Bogotá) como 'AAAA-MM-DD'. */
const hoy = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

function ajustarFiltros() {
  const tipo = FILTRO[$('reporte-nombre').value];
  mostrar($('reporte-desde-campo'), tipo === 'rango');
  mostrar($('reporte-hasta-campo'), tipo === 'rango');
  mostrar($('reporte-fecha-campo'), tipo === 'dia');
}

function leerFiltros() {
  const tipo = FILTRO[$('reporte-nombre').value];
  if (tipo === 'rango') return { desde: $('reporte-desde').value, hasta: $('reporte-hasta').value };
  if (tipo === 'dia') return { fecha: $('reporte-fecha').value };
  return {};
}

function validar(filtros) {
  const reglas = [];
  if ('desde' in filtros) {
    reglas.push([$('reporte-desde'), filtros.desde ? '' : 'Indique la fecha desde.']);
    reglas.push([
      $('reporte-hasta'),
      !filtros.hasta
        ? 'Indique la fecha hasta.'
        : filtros.desde && filtros.hasta < filtros.desde
          ? 'La fecha hasta debe ser igual o posterior a desde.'
          : '',
    ]);
  }
  return reglas.map(([control, mensaje]) => marcarCampo(control, mensaje)).every(Boolean);
}

/** Resumen como lista dt/dd (las distribuciones del financiero se aplanan). */
function pintarResumen(resumen = {}) {
  const pares = [];
  for (const [clave, valor] of Object.entries(resumen)) {
    if (valor && typeof valor === 'object') {
      for (const [grupo, g] of Object.entries(valor))
        pares.push([
          `${clave.replace('por', 'Por ')} · ${grupo}`,
          `${g.numero} · ${formatearCOP(g.total)}`,
        ]);
    } else {
      const enPesos =
        EN_PESOS.includes(clave) || (estado.nombre === 'ingresos' && clave === 'total');
      pares.push([ETIQUETAS[clave] ?? clave, enPesos ? formatearCOP(valor) : String(valor)]);
    }
  }
  $('resultado-resumen').replaceChildren(
    ...pares.map(([dt, dd]) => {
      const nodo = clonar('tpl-resumen');
      nodo.querySelector('dt').textContent = dt;
      nodo.querySelector('dd').textContent = dd;
      return nodo;
    })
  );
}

/** Detalle adicional: las facturas anuladas (financiero) o los ingresos rechazados (restringidos). */
function pintarExtra(reporte) {
  const extra = reporte.anuladas
    ? {
        titulo: 'Facturas anuladas (no suman al total)',
        columnas: reporte.columnas,
        filas: reporte.anuladas,
      }
    : reporte.rechazos
      ? {
          titulo: 'Intentos de ingreso rechazados',
          columnas: [
            { clave: 'hora', titulo: 'Hora' },
            { clave: 'placa', titulo: 'Placa' },
            { clave: 'tipo', titulo: 'Tipo' },
            { clave: 'puerta', titulo: 'Puerta' },
            { clave: 'motivo', titulo: 'Motivo' },
          ],
          filas: reporte.rechazos,
        }
      : null;
  mostrar($('resultado-extra-titulo'), Boolean(extra));
  if (!extra) return mostrar($('resultado-extra'), false);
  $('resultado-extra-titulo').textContent = extra.titulo;
  return pintarReporte($('resultado-extra'), extra);
}

function pintarPaginacion(meta) {
  mostrar($('resultado-paginacion'), Boolean(meta) && meta.total > meta.limit);
  if (!meta) return;
  const paginas = Math.max(1, Math.ceil(meta.total / meta.limit));
  $('resultado-pagina').textContent = `Página ${meta.page} de ${paginas} · ${meta.total} registros`;
  $('resultado-anterior').disabled = meta.page <= 1;
  $('resultado-siguiente').disabled = meta.page >= paginas;
}

async function generar(page = 1) {
  const boton = $('reporte-generar');
  botonCargando(boton, true, 'Generando…');
  try {
    const filtros = PAGINADOS.includes(estado.nombre)
      ? { ...estado.filtros, page, limit: POR_PAGINA }
      : estado.filtros;
    const { data, meta } = await generarReporte(estado.nombre, filtros);
    estado.page = page;
    $('resultado-titulo').textContent = data.titulo;
    $('resultado-periodo').textContent = data.periodo
      ? `Periodo: ${data.periodo.desde} a ${data.periodo.hasta}`
      : '';
    pintarResumen(data.resumen);
    mostrar($('resultado-calor'), Boolean(data.calor));
    if (data.calor) ponerMapaCalor($('resultado-calor'), data.calor);
    pintarReporte($('resultado-tabla'), data);
    pintarExtra(data);
    pintarPaginacion(meta);
    mostrar($('panel-resultado'));
    mostrar($('reporte-csv'), tienePermiso('reportes.exportar'));
    mostrar($('reporte-pdf'), tienePermiso('reportes.exportar'));
  } catch (error) {
    if (error.status === 401) return;
    if (error.code === 'VALIDACION') {
      const sinCampo = pintarErroresApi(error, {
        desde: 'reporte-desde',
        hasta: 'reporte-hasta',
        fecha: 'reporte-fecha',
      });
      if (sinCampo.length) mostrarAviso(sinCampo.join(' '), 'error');
    } else {
      mostrarAviso(error.message, 'error');
    }
  } finally {
    botonCargando(boton, false);
  }
}

/** Descarga el reporte generado en CSV o PDF con el enlace oculto de la página. */
async function descargar(formato, boton) {
  botonCargando(boton, true, 'Descargando…');
  const archivo = await descargarReporte(estado.nombre, estado.filtros, formato);
  botonCargando(boton, false);
  if (!archivo) return mostrarAviso('No se pudo descargar el reporte.', 'error');
  const enlace = $('reporte-descarga');
  const url = URL.createObjectURL(archivo);
  enlace.href = url;
  enlace.download = `reporte-${estado.nombre}${estado.filtros.desde ? `-${estado.filtros.desde}-${estado.filtros.hasta}` : ''}.${formato}`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return null;
}

$('reporte-nombre').addEventListener('change', () => {
  ajustarFiltros();
  mostrar($('panel-resultado'), false);
  mostrar($('reporte-csv'), false);
  mostrar($('reporte-pdf'), false);
});
$('form-reporte').addEventListener('submit', (e) => {
  e.preventDefault();
  limpiarErrores($('form-reporte'));
  const filtros = leerFiltros();
  if (!validar(filtros)) return;
  estado.nombre = $('reporte-nombre').value;
  estado.filtros = filtros;
  generar(1);
});
$('reporte-csv').addEventListener('click', (e) => descargar('csv', e.currentTarget));
$('reporte-pdf').addEventListener('click', (e) => descargar('pdf', e.currentTarget));
$('resultado-anterior').addEventListener('click', () => generar(estado.page - 1));
$('resultado-siguiente').addEventListener('click', () => generar(estado.page + 1));

if (marco?.permitido) {
  const dia = hoy();
  $('reporte-desde').value = `${dia.slice(0, 8)}01`;
  $('reporte-hasta').value = dia;
  $('reporte-fecha').value = dia;
  ajustarFiltros();
}
