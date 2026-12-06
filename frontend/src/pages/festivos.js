// Página · Configuración › Festivos (spec 016: HU-67, HU-69): festivos del año con su origen y estado, sincronización
// con la API externa Nager.Date (la hace el servidor), nuevo día manual y activar / desactivar. El efecto en el pico y
// placa (HU-68) se ve en el aviso «Pico y placa hoy» de las otras pantallas.
import {
  listarFestivos,
  crearFestivo,
  cambiarEstadoFestivo,
  sincronizarFestivos,
} from '../services/festivos.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { conectarTabla } from '../organisms/data-table/data-table.js';
import { abrirDialogo, cerrarDialogo, confirmar } from '../organisms/modal/modal.js';
import { mostrarAlerta } from '../molecules/alert/alert.js';
import { marcarCampo, limpiarErrores, pintarErroresApi } from '../molecules/field/field.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { ponerChipActivo } from '../atoms/status-chip/status-chip.js';
import { botonCargando } from '../atoms/button/button.js';
import { tienePermiso } from '../utils/sesion.js';
import { $, mostrar } from '../utils/dom.js';
import { plural } from '../utils/formato.js';

const marco = montarMarco({ permiso: 'restricciones.ver', alSalir: cerrarSesion });

const FUENTE = { nager: 'Nager.Date', manual: 'Manual' };
const puede = {
  crear: tienePermiso('restricciones.crear'),
  estado: tienePermiso('restricciones.cambiar_estado'),
};
/** Estado de la página: año y página que se ven. */
const estado = { anio: new Date().getFullYear(), page: 1 };

/** 'AAAA-MM-DD' → 'DD/MM/AAAA' (sin pasar por Date, para no correr el día por la zona horaria). */
const fechaCorta = (fecha) => fecha.split('-').reverse().join('/');

// ---------------------------------------------------------------- listado (HU-69)
const tabla = conectarTabla($('tabla-festivos'), {
  plantilla: 'tpl-festivo',
  idDe: (f) => f.idFestivo,
  onPagina: (pagina) => cargar(pagina),
  rellenar(fila, f) {
    fila.querySelector('.js-fecha').textContent = fechaCorta(f.fecha);
    fila.querySelector('.js-dia').textContent = f.diaSemana;
    fila.querySelector('.js-nombre').textContent = f.nombre;
    fila.querySelector('.js-fuente').textContent = FUENTE[f.fuente];
    ponerChipActivo(fila.querySelector('.js-estado'), f.estado);
    const cambiar = fila.querySelector('.js-cambiar');
    const accion = f.estado === 'activo' ? 'Desactivar' : 'Activar';
    cambiar.classList.toggle('hidden', !puede.estado);
    cambiar.querySelector('span').textContent = accion;
    cambiar.setAttribute(
      'aria-label',
      `${accion} el festivo ${f.nombre} del ${fechaCorta(f.fecha)}`
    );
    cambiar.addEventListener('click', () => alternarEstado(f, cambiar));
  },
});

async function cargar(page = estado.page) {
  estado.page = page;
  $('panel-festivos-titulo').textContent = `Festivos de ${estado.anio}`;
  tabla.cargando(true);
  try {
    const { data, meta } = await listarFestivos({ anio: estado.anio, page });
    tabla.pintar(data, meta);
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
    tabla.pintar([]);
  } finally {
    tabla.cargando(false);
  }
}

const campoAnio = $('filtro-anio');
$('form-anio').addEventListener('submit', (e) => {
  e.preventDefault();
  const anio = Number(campoAnio.value);
  if (
    !marcarCampo(
      campoAnio,
      Number.isInteger(anio) && anio >= 2000 && anio <= 2100 ? '' : 'El año va de 2000 a 2100.'
    )
  )
    return;
  estado.anio = anio;
  mostrarAlerta($('festivos-resultado'), '');
  cargar(1);
});

// ---------------------------------------------------------------- sincronizar (HU-67)
async function sincronizar(e) {
  const boton = e.currentTarget;
  const resultado = $('festivos-resultado');
  botonCargando(boton, true, 'Consultando Nager.Date…');
  try {
    const r = await sincronizarFestivos(estado.anio);
    mostrarAlerta(
      resultado,
      `${r.anio}: Nager.Date entregó ${plural(r.recibidos, 'festivo')} · ${plural(r.agregados, 'agregado')} · ${plural(r.actualizados, 'actualizado')} · ${r.sinCambios} sin cambios.`,
      'info'
    );
    cargar(1);
  } catch (error) {
    if (error.status === 401) return;
    // 502/503/504: la API externa falló; los festivos guardados no cambiaron.
    mostrarAlerta(
      resultado,
      error.status >= 502 ? `${error.message} Los festivos guardados no cambiaron.` : error.message,
      'error'
    );
  } finally {
    botonCargando(boton, false);
  }
}

// ---------------------------------------------------------------- activar / desactivar (HU-69)
async function alternarEstado(f, origen) {
  const nuevo = f.estado === 'activo' ? 'inactivo' : 'activo';
  if (nuevo === 'inactivo') {
    const acepta = await confirmar({
      titulo: `Desactivar ${f.nombre}`,
      mensaje: `El ${fechaCorta(f.fecha)} volverá a aplicar el pico y placa.`,
      textoConfirmar: 'Desactivar',
      origen,
    });
    if (!acepta) return;
  }
  try {
    await cambiarEstadoFestivo(f.idFestivo, nuevo);
    mostrarAviso(
      nuevo === 'inactivo'
        ? 'Festivo desactivado: ese día aplica el pico y placa'
        : 'Festivo activado: ese día no hay pico y placa',
      'success'
    );
    cargar();
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
  }
}

// ---------------------------------------------------------------- nuevo festivo manual (HU-69)
const dialogo = $('dialogo-festivo');
const formulario = $('form-festivo');
const alerta = $('festivo-alerta');
const campo = { fecha: $('festivo-fecha'), nombre: $('festivo-nombre') };

function abrirFormulario(origen) {
  limpiarErrores(formulario);
  mostrarAlerta(alerta, '');
  campo.fecha.value = '';
  campo.nombre.value = '';
  abrirDialogo(dialogo, { origen, foco: campo.fecha });
}

formulario.addEventListener('submit', async (e) => {
  e.preventDefault();
  limpiarErrores(formulario);
  mostrarAlerta(alerta, '');
  const datos = { fecha: campo.fecha.value, nombre: campo.nombre.value.trim() };
  const valido = [
    [campo.fecha, datos.fecha ? '' : 'Indique la fecha.'],
    [
      campo.nombre,
      datos.nombre.length < 3 || datos.nombre.length > 80
        ? 'El nombre debe tener entre 3 y 80 caracteres.'
        : '',
    ],
  ]
    .map(([control, mensaje]) => marcarCampo(control, mensaje))
    .every(Boolean);
  if (!valido) {
    formulario.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  const boton = $('festivo-guardar');
  botonCargando(boton, true, 'Guardando…');
  try {
    const creado = await crearFestivo(datos);
    mostrarAviso('Festivo agregado: ese día no hay pico y placa', 'success');
    cerrarDialogo(dialogo);
    estado.anio = Number(creado.fecha.slice(0, 4));
    campoAnio.value = String(estado.anio);
    cargar(1);
  } catch (error) {
    if (error.status === 401) return;
    if (error.code === 'VALIDACION') {
      const sinCampo = pintarErroresApi(error, {
        fecha: 'festivo-fecha',
        nombre: 'festivo-nombre',
      });
      if (sinCampo.length) mostrarAlerta(alerta, sinCampo.join(' '), 'error');
    } else {
      // FESTIVO_DUPLICADO
      mostrarAlerta(alerta, error.message, 'error');
    }
  } finally {
    botonCargando(boton, false);
  }
});

// ---------------------------------------------------------------- arranque
if (marco?.permitido) {
  campoAnio.value = String(estado.anio);
  mostrar($('accion-nuevo'), puede.crear);
  mostrar($('accion-sincronizar'), puede.crear);
  $('accion-nuevo').addEventListener('click', (e) => abrirFormulario(e.currentTarget));
  $('accion-sincronizar').addEventListener('click', sincronizar);
  cargar(1);
}
