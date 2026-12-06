// Página · Panel del cliente › Mis vehículos (HU-28 E3 · RF-VEH-12): solo los vehículos de la sesión.
import { misVehiculos } from '../services/vehiculos.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { conectarTabla } from '../organisms/data-table/data-table.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { ponerChip } from '../atoms/status-chip/status-chip.js';
import { ponerPlaca } from '../atoms/plate/plate.js';
import { $ } from '../utils/dom.js';
import { restriccionHoy } from '../services/restricciones.service.js';
import { ponerPicoPlaca } from '../molecules/pico-placa/pico-placa.js';
import { tienePermiso } from '../utils/sesion.js';

const marco = montarMarco({ permiso: 'perfil.ver', alSalir: cerrarSesion });

const TIPO = { carro: 'Carro', moto: 'Moto' };

const tabla = conectarTabla($('tabla-mis-vehiculos'), {
  plantilla: 'tpl-mi-vehiculo',
  idDe: (v) => v.idVehiculo,
  rellenar(fila, v) {
    ponerPlaca(fila.querySelector('.js-placa'), v.placa);
    fila.querySelector('.js-tipo').textContent = TIPO[v.tipo];
    fila.querySelector('.js-marca').textContent = v.marca;
    fila.querySelector('.js-color').textContent = v.color;
    fila.querySelector('.js-modelo').textContent = String(v.modelo);
    ponerChip(
      fila.querySelector('.js-dentro'),
      v.dentro ? 'Dentro del parqueadero' : 'Fuera',
      v.dentro ? 'occupied' : 'neutral'
    );
  },
});

async function cargar() {
  tabla.cargando(true);
  try {
    tabla.pintar(await misVehiculos());
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
    tabla.pintar([]);
  } finally {
    tabla.cargando(false);
  }
}

/** Aviso «Pico y placa hoy» (spec 006, HU-30): informativo; si falla, la pantalla sigue igual. */
async function mostrarPicoPlaca() {
  if (!tienePermiso('restricciones.ver')) return;
  try {
    ponerPicoPlaca($('pico-placa-hoy'), await restriccionHoy());
  } catch {
    // Sin aviso: no es crítico para la pantalla.
  }
}

if (marco?.permitido) {
  mostrarPicoPlaca();
  cargar();
}
