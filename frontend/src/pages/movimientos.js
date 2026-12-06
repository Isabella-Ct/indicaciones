// Página · Movimientos (caseta, HU-31..HU-35): registrar entrada con su ticket, registrar salida por placa
// o ticket, vehículos dentro con su tiempo y anulación de entradas erróneas. Aviso de pico y placa de hoy.
// Spec 009 (HU-39..HU-41): liquidación y cobro después de la salida, con su factura.
import {
  registrarEntrada,
  registrarSalida,
  listarMovimientos,
  anularMovimiento,
} from '../services/movimientos.service.js';
import { obtenerTicket } from '../services/tickets.service.js';
import { registrarPago, emitirFactura } from '../services/facturas.service.js';
import { listarParqueaderos, listarPuertas } from '../services/parqueaderos.service.js';
import { listarCeldas } from '../services/celdas.service.js';
import { buscarPorPlaca } from '../services/vehiculos.service.js';
import { restriccionHoy } from '../services/restricciones.service.js';
import { lecturaPendiente, descartarLectura } from '../services/lecturas.service.js';
import { cerrarSesion } from '../services/auth.service.js';
import { montarMarco } from '../templates/app-layout/app-layout.js';
import { conectarTabla } from '../organisms/data-table/data-table.js';
import { ponerTicket } from '../organisms/ticket/ticket.js';
import { abrirDialogo, cerrarDialogo } from '../organisms/modal/modal.js';
import { conectarSelectorTipo } from '../molecules/tiles/tiles.js';
import { ponerPicoPlaca } from '../molecules/pico-placa/pico-placa.js';
import { ponerCobro } from '../molecules/charge/charge.js';
import { consultarCada } from '../utils/consulta-periodica.js';
import { conectarBusqueda } from '../molecules/search-box/search-box.js';
import { mostrarAlerta } from '../molecules/alert/alert.js';
import { marcarCampo, limpiarErrores, pintarErroresApi } from '../molecules/field/field.js';
import { mostrarAviso } from '../molecules/toast/toast.js';
import { ponerPlaca } from '../atoms/plate/plate.js';
import { botonCargando } from '../atoms/button/button.js';
import { clonar } from '../utils/plantillas.js';
import { tienePermiso } from '../utils/sesion.js';
import { $, mostrar } from '../utils/dom.js';
import {
  formatearFechaHora,
  formatearHora,
  formatearDuracion,
  formatearCOP,
} from '../utils/formato.js';
import { normalizarPlaca, placaValida, mensajeFormato } from '../utils/placa.js';

const marco = montarMarco({ permiso: 'movimientos.ver', alSalir: cerrarSesion });

const TIPO = { carro: 'Carro', moto: 'Moto' };
const puede = {
  registrar: tienePermiso('movimientos.crear'),
  anular: tienePermiso('movimientos.anular'),
};
/** Estado de la página: los datos viven aquí, no en el DOM. */
const estado = {
  sedes: [],
  idParqueadero: null,
  vehiculo: undefined,
  placaBuscada: '',
  salida: null,
  anulando: null,
  q: '',
  cobro: null,
  lecturas: { entrada: null, salida: null },
};

const sedeActual = () => estado.sedes.find((p) => p.idParqueadero === estado.idParqueadero);

function llenarSelect(select, opciones, { conVacia } = {}) {
  const vacia = conVacia ? [select.querySelector('option[value=""]') ?? clonar('tpl-opcion')] : [];
  if (conVacia) {
    vacia[0].value = '';
    vacia[0].textContent = conVacia;
  }
  select.replaceChildren(
    ...vacia,
    ...opciones.map(([valor, texto]) => {
      const opcion = clonar('tpl-opcion');
      opcion.value = String(valor);
      opcion.textContent = texto;
      return opcion;
    })
  );
}

// ---------------------------------------------------------------- entrada (HU-31, HU-32)
const formEntrada = $('form-entrada');
const campoPlaca = $('entrada-placa');
const alertaEntrada = $('entrada-alerta');
const tipoNuevo = conectarSelectorTipo($('entrada-tipo'), { onCambio: () => cargarCeldas() });

/** Tipo del vehículo: el registrado o el elegido para una placa nueva. */
const tipoActual = () => estado.vehiculo?.tipo ?? tipoNuevo.valor();

async function cargarCeldas() {
  if (!estado.idParqueadero) return;
  try {
    const { data } = await listarCeldas({
      parqueadero: estado.idParqueadero,
      tipo: tipoActual(),
      estado: 'disponible',
    });
    llenarSelect(
      $('entrada-celda'),
      data.map((c) => [
        c.idCelda,
        `${c.codigo} · piso ${c.piso}${c.area ? ` · área ${c.area}` : ''}`,
      ]),
      {
        conVacia: data.length
          ? 'Asignar automáticamente (menor código)'
          : `Sin celdas disponibles para ${tipoActual()}`,
      }
    );
  } catch {
    // Si falla, la celda se asigna automáticamente.
  }
}

/** Busca el vehículo de la placa: si existe fija su tipo; si no, pide el tipo (vehículo ocasional). */
async function buscarVehiculo() {
  const placa = normalizarPlaca(campoPlaca.value);
  campoPlaca.value = placa;
  if (placa === estado.placaBuscada) return;
  estado.placaBuscada = placa;
  estado.vehiculo = undefined;
  const pista = $('entrada-placa-hint');
  if (placa.length < 5) {
    pista.textContent = 'Escriba la placa: el sistema busca el vehículo.';
    mostrar($('entrada-tipo'), false);
    mostrar($('entrada-nuevo'), false);
    return;
  }
  try {
    const v = await buscarPorPlaca(placa);
    estado.vehiculo = v;
    pista.textContent = v
      ? `${TIPO[v.tipo]} · ${v.marca} · ${v.color} · ${v.propietario?.nombre ?? 'sin propietario'}${v.dentro ? ' · YA ESTÁ DENTRO' : ''}`
      : 'Vehículo nuevo: se registrará como ocasional (sin propietario).';
  } catch {
    estado.vehiculo = null;
    pista.textContent = 'No se pudo buscar el vehículo; indique el tipo.';
  }
  mostrar($('entrada-tipo'), !estado.vehiculo);
  mostrar($('entrada-nuevo'), !estado.vehiculo);
  cargarCeldas();
}

campoPlaca.addEventListener('input', () => {
  campoPlaca.value = campoPlaca.value.toUpperCase();
});
campoPlaca.addEventListener('change', buscarVehiculo);

function mostrarTicket(movimiento) {
  ponerTicket($('ticket-ultimo'), {
    codigo: movimiento.ticket.codigo,
    valido: movimiento.ticket.valido,
    extraviado: movimiento.ticket.extraviado,
    parqueadero: movimiento.parqueadero.nombre,
    movimiento,
  });
  $('ticket-imprimir').href = `/ticket.html?codigo=${encodeURIComponent(movimiento.ticket.codigo)}`;
  mostrar($('ticket-vacio'), false);
  mostrar($('ticket-emitido'));
}

formEntrada.addEventListener('submit', async (e) => {
  e.preventDefault();
  limpiarErrores(formEntrada);
  mostrarAlerta(alertaEntrada, '');
  await buscarVehiculo();
  const placa = normalizarPlaca(campoPlaca.value);
  const tipo = tipoActual();
  let valido = marcarCampo(
    campoPlaca,
    !placa ? 'Ingrese la placa.' : placaValida(placa, tipo) ? '' : mensajeFormato(tipo)
  );
  valido =
    marcarCampo($('entrada-puerta'), $('entrada-puerta').value ? '' : 'Elija la puerta.') && valido;
  if (!valido) return formEntrada.querySelector('[aria-invalid="true"]')?.focus();

  const datos = { placa, idPuerta: Number($('entrada-puerta').value) };
  if ($('entrada-celda').value) datos.idCelda = Number($('entrada-celda').value);
  // Spec 014 (HU-59): la lectura de placa usada y, si es dudosa, la confirmación del operador.
  const lecturaEntrada = estado.lecturas.entrada;
  if (lecturaEntrada?.usada && lecturaEntrada.puerta.idPuerta === datos.idPuerta) {
    datos.idLectura = lecturaEntrada.idLectura;
    datos.confirmarLectura = $('entrada-confirmar-lectura').checked;
  }
  if (!estado.vehiculo) {
    datos.tipo = tipo;
    if ($('entrada-color').value.trim()) datos.color = $('entrada-color').value.trim();
    if ($('entrada-marca').value.trim()) datos.marca = $('entrada-marca').value.trim();
  }
  const boton = $('entrada-guardar');
  botonCargando(boton, true, 'Registrando…');
  try {
    const movimiento = await registrarEntrada(datos);
    mostrarTicket(movimiento);
    // Spec 012 (HU-55): si el vehículo tenía reserva, la entrada usó su celda y la reserva quedó cumplida.
    const conReserva = movimiento.reserva ? ` · reserva ${movimiento.reserva.codigo} cumplida` : '';
    mostrarAviso(
      `Entrada registrada: ${movimiento.vehiculo.placa} en la celda ${movimiento.celda.codigo}${conReserva}`,
      'success'
    );
    formEntrada.reset();
    if (datos.idLectura) ponerLectura('entrada', null);
    estado.placaBuscada = '';
    estado.vehiculo = undefined;
    mostrar($('entrada-tipo'), false);
    mostrar($('entrada-nuevo'), false);
    $('entrada-placa-hint').textContent = 'Escriba la placa: el sistema busca el vehículo.';
    campoPlaca.focus();
    cargarCeldas();
    consulta?.ahora();
  } catch (error) {
    if (error.status === 401) return;
    if (error.code === 'VALIDACION') {
      const sinCampo = pintarErroresApi(error, {
        placa: 'entrada-placa',
        tipo: 'entrada-tipo-carro',
        idPuerta: 'entrada-puerta',
        idCelda: 'entrada-celda',
        color: 'entrada-color',
        marca: 'entrada-marca',
      });
      if (sinCampo.length) mostrarAlerta(alertaEntrada, sinCampo.join(' '), 'error');
    } else {
      // PICO_Y_PLACA (con el motivo completo), VEHICULO_DENTRO, SIN_CELDAS, CELDA_NO_DISPONIBLE, PUERTA_NO_VALIDA.
      const detalle =
        error.code === 'PICO_Y_PLACA' && error.details?.[0]?.mensaje
          ? ` ${error.details[0].mensaje}`
          : '';
      mostrarAlerta(alertaEntrada, `${error.message}.${detalle}`.replace('..', '.'), 'error');
    }
  } finally {
    botonCargando(boton, false);
  }
});

// ---------------------------------------------------------------- salida (HU-33)
const formSalida = $('form-salida');
const alertaSalida = $('salida-alerta');

function mostrarSalida(m) {
  estado.salida = m;
  ponerPlaca($('salida-placa'), m.vehiculo.placa);
  $('salida-celda').textContent = `${m.celda.codigo} · piso ${m.celda.piso}`;
  $('salida-entrada').textContent = formatearFechaHora(m.fechaHoraEntrada);
  $('salida-tiempo').textContent = formatearDuracion(m.minutosTranscurridos);
  $('salida-ticket').textContent = m.ticket?.codigo ?? '—';
  limpiarErrores(formSalida);
  mostrarAlerta(alertaSalida, '');
  mostrar(formSalida);
  mostrar($('salida-resultado'), false);
  mostrar($('cobro'), false);
  $('salida-puerta').focus();
}

$('form-buscar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const campo = $('salida-buscar');
  const texto = campo.value.trim().toUpperCase();
  marcarCampo(campo, '');
  mostrar(formSalida, false);
  if (!texto) return marcarCampo(campo, 'Escriba la placa o el código del ticket.');
  try {
    let movimiento = null;
    // Un texto que empieza por «T-» es un ticket (lector o digitado); si no, una placa.
    if (/^T-\d+$/.test(texto)) {
      const ticket = await obtenerTicket(texto);
      movimiento = ticket.movimiento.estado === 'abierto' ? ticket.movimiento : null;
      $('salida-extraviado').checked = false;
    } else {
      const { data } = await listarMovimientos({
        placa: normalizarPlaca(texto),
        estado: 'abierto',
        limit: 1,
      });
      movimiento = data[0] ?? null;
      $('salida-extraviado').checked = true;
    }
    if (!movimiento) return marcarCampo(campo, 'El vehículo no tiene una entrada registrada');
    mostrarSalida(movimiento);
  } catch (error) {
    if (error.status === 404) marcarCampo(campo, 'El ticket no existe.');
    else if (error.status !== 401) marcarCampo(campo, error.message);
  }
});

formSalida.addEventListener('submit', async (e) => {
  e.preventDefault();
  limpiarErrores(formSalida);
  mostrarAlerta(alertaSalida, '');
  if (
    !marcarCampo($('salida-puerta'), $('salida-puerta').value ? '' : 'Elija la puerta de salida.')
  )
    return $('salida-puerta').focus();
  const boton = $('salida-guardar');
  botonCargando(boton, true, 'Registrando…');
  try {
    const datosSalida = {
      idPuerta: Number($('salida-puerta').value),
      ticketExtraviado: $('salida-extraviado').checked,
    };
    // Spec 014 (HU-59): la lectura de la puerta de salida usada para buscar el vehículo.
    const lecturaSalida = estado.lecturas.salida;
    if (lecturaSalida?.usada && lecturaSalida.puerta.idPuerta === datosSalida.idPuerta) {
      datosSalida.idLectura = lecturaSalida.idLectura;
      datosSalida.confirmarLectura = $('salida-confirmar-lectura').checked;
    }
    const m = await registrarSalida(estado.salida.idMovimiento, datosSalida);
    if (datosSalida.idLectura) ponerLectura('salida', null);
    mostrar(formSalida, false);
    $('salida-resultado').querySelector('p').textContent =
      `Salida registrada: ${m.vehiculo.placa} · ${formatearDuracion(m.minutosEstadia)} de estadía (${m.minutosEstadia} min). La celda ${m.celda.codigo} quedó disponible.`;
    mostrar($('salida-resultado'));
    $('salida-buscar').value = '';
    // Spec 009: liquidación y cobro (HU-39, HU-40).
    mostrarCobro(m);
    cargarCeldas();
    consulta?.ahora();
  } catch (error) {
    if (error.status === 401) return;
    if (error.code === 'VALIDACION') pintarErroresApi(error, { idPuerta: 'salida-puerta' });
    else mostrarAlerta(alertaSalida, error.message, 'error');
  } finally {
    botonCargando(boton, false);
  }
});

// ---------------------------------------------------------------- liquidación y cobro (spec 009: HU-39, HU-40, HU-41)
const formCobro = $('form-cobro');
const campoMetodo = $('cobro-metodo');
const campoRecibido = $('cobro-recibido');

function actualizarCambio() {
  const total = estado.cobro?.liquidacion.total ?? 0;
  const recibido = Number(campoRecibido.value);
  const texto = !campoRecibido.value
    ? ''
    : recibido >= total
      ? `Cambio: ${formatearCOP(recibido - total)}`
      : `Faltan ${formatearCOP(total - recibido)}`;
  $('cobro-cambio').textContent = texto;
}

function ajustarMetodo() {
  const efectivo = campoMetodo.value === 'efectivo';
  mostrar($('cobro-recibido-campo'), efectivo);
  mostrar($('cobro-referencia-campo'), !efectivo);
}

/** Muestra la liquidación de la salida y el formulario de cobro; sin tarifa, el aviso del Administrador. */
function mostrarCobro(m) {
  estado.cobro = { idMovimiento: m.idMovimiento, liquidacion: m.liquidacion };
  limpiarErrores(formCobro);
  mostrarAlerta($('cobro-alerta'), '');
  mostrar($('cobro-resultado'), false);
  mostrar($('cobro'));
  const sinTarifa = !m.liquidacion;
  mostrarAlerta(
    $('cobro-sin-tarifa'),
    sinTarifa
      ? `${m.liquidacionError?.message ?? 'No se pudo liquidar'}: avise al Administrador para configurar la tarifa.`
      : '',
    'error'
  );
  mostrar($('cobro-liquidacion'), !sinTarifa);
  mostrar(formCobro, !sinTarifa && puede.registrar);
  if (sinTarifa) return;
  ponerCobro($('cobro-liquidacion'), m.liquidacion);
  campoMetodo.value = 'efectivo';
  campoRecibido.value = m.liquidacion.total ? '' : '0';
  $('cobro-referencia').value = '';
  $('cobro-con-tercero').checked = false;
  mostrar($('cobro-tercero'), false);
  $('cobro-guardar').querySelector('span').textContent = m.liquidacion.total
    ? 'Cobrar y emitir factura'
    : 'Emitir comprobante en $ 0';
  ajustarMetodo();
  actualizarCambio();
  (m.liquidacion.total ? campoRecibido : $('cobro-guardar')).focus();
}

campoMetodo.addEventListener('change', ajustarMetodo);
campoRecibido.addEventListener('input', actualizarCambio);
$('cobro-con-tercero').addEventListener('change', (e) =>
  mostrar($('cobro-tercero'), e.target.checked)
);

formCobro.addEventListener('submit', async (e) => {
  e.preventDefault();
  limpiarErrores(formCobro);
  mostrarAlerta($('cobro-alerta'), '');
  const metodo = campoMetodo.value;
  const total = estado.cobro.liquidacion.total;
  const datos = { idMovimiento: estado.cobro.idMovimiento, metodo };
  let valido;
  if (metodo === 'efectivo') {
    const recibido = Number(campoRecibido.value);
    valido = marcarCampo(
      campoRecibido,
      campoRecibido.value === ''
        ? 'Ingrese el valor recibido.'
        : recibido < total
          ? `El valor recibido no alcanza: faltan ${formatearCOP(total - recibido)}.`
          : ''
    );
    datos.valorRecibido = recibido;
  } else {
    const referencia = $('cobro-referencia').value.trim();
    valido = marcarCampo(
      $('cobro-referencia'),
      referencia.length < 4
        ? 'Ingrese el número de referencia o autorización (4 a 40 caracteres).'
        : ''
    );
    datos.referencia = referencia;
  }
  if ($('cobro-con-tercero').checked) {
    const documento = $('cobro-tercero-documento').value.trim();
    const nombre = $('cobro-tercero-nombre').value.trim();
    valido =
      marcarCampo(
        $('cobro-tercero-documento'),
        documento.length < 5 ? 'El documento debe tener entre 5 y 20 caracteres.' : ''
      ) && valido;
    valido =
      marcarCampo(
        $('cobro-tercero-nombre'),
        nombre.length < 3 ? 'La razón social debe tener entre 3 y 100 caracteres.' : ''
      ) && valido;
    datos.tercero = { documento, nombre };
  }
  if (!valido) return formCobro.querySelector('[aria-invalid="true"]')?.focus();
  const boton = $('cobro-guardar');
  botonCargando(boton, true, 'Cobrando…');
  try {
    const { pago, factura } = await registrarPago(datos);
    // RF-FAC-10: se emite el comprobante (y se envía al correo si el cliente tiene).
    let enviadaA = null;
    try {
      enviadaA = (await emitirFactura(factura.idFactura)).enviadaA;
    } catch {
      // El pago ya quedó; el comprobante se puede reenviar desde su página.
    }
    mostrar(formCobro, false);
    const cambio =
      pago.metodo === 'efectivo' && pago.cambio ? ` · cambio ${formatearCOP(pago.cambio)}` : '';
    $('cobro-resultado').querySelector('p').textContent =
      `Factura ${factura.numero} por ${formatearCOP(factura.total)}${cambio}${enviadaA ? ` · enviada a ${enviadaA}` : ''}.`;
    $('cobro-comprobante').href = `/factura.html?id=${factura.idFactura}`;
    mostrar($('cobro-resultado'));
    $('cobro-comprobante').focus();
  } catch (error) {
    if (error.status === 401) return;
    if (error.code === 'VALIDACION') {
      const sinCampo = pintarErroresApi(error, {
        valorRecibido: 'cobro-recibido',
        referencia: 'cobro-referencia',
        metodo: 'cobro-metodo',
        tercero: 'cobro-tercero-documento',
      });
      if (sinCampo.length) mostrarAlerta($('cobro-alerta'), sinCampo.join(' '), 'error');
    } else {
      // YA_PAGADO, SIN_TARIFA, MOVIMIENTO_NO_CERRADO…
      mostrarAlerta($('cobro-alerta'), error.message, 'error');
    }
  } finally {
    botonCargando(boton, false);
  }
});

// ---------------------------------------------------------------- vehículos dentro (HU-34)
const tablaDentro = conectarTabla($('tabla-dentro'), {
  plantilla: 'tpl-dentro',
  idDe: (m) => m.idMovimiento,
  rellenar(fila, m) {
    fila.classList.toggle('organism-log-table-row--alert', m.masDe24h);
    ponerPlaca(fila.querySelector('.js-placa'), m.vehiculo.placa);
    fila.querySelector('.js-tipo').textContent = TIPO[m.vehiculo.tipo];
    fila.querySelector('.js-celda').textContent = m.celda.codigo;
    fila.querySelector('.js-entrada').textContent = formatearFechaHora(m.fechaHoraEntrada);
    fila.querySelector('.js-tiempo').textContent = formatearDuracion(m.minutosTranscurridos);
    fila.querySelector('.js-alerta').classList.toggle('hidden', !m.masDe24h);
    const ticket = fila.querySelector('.js-ticket');
    ticket.href = `/ticket.html?codigo=${encodeURIComponent(m.ticket?.codigo ?? '')}`;
    ticket.setAttribute('aria-label', `Ver el ticket de ${m.vehiculo.placa}`);
    const salida = fila.querySelector('.js-salida');
    salida.classList.toggle('hidden', !puede.registrar);
    salida.setAttribute('aria-label', `Registrar la salida de ${m.vehiculo.placa}`);
    salida.addEventListener('click', () => {
      $('salida-buscar').value = m.vehiculo.placa;
      $('salida-extraviado').checked = false;
      mostrarSalida(m);
      $('salida-titulo').scrollIntoView({ block: 'start' });
    });
    const anular = fila.querySelector('.js-anular');
    anular.classList.toggle('hidden', !puede.anular);
    anular.setAttribute('aria-label', `Anular la entrada de ${m.vehiculo.placa}`);
    anular.addEventListener('click', () => abrirAnulacion(m, anular));
  },
});

async function cargarDentro() {
  try {
    const { data } = await listarMovimientos({ estado: 'abierto', q: estado.q || undefined });
    tablaDentro.pintar(
      data.filter(
        (m) => m.parqueadero.idParqueadero === estado.idParqueadero || estado.sedes.length <= 1
      )
    );
    $('dentro-actualizado').textContent = `Actualizado a las ${formatearHora(new Date())}`;
  } catch (error) {
    if (error.status !== 401) $('dentro-actualizado').textContent = error.message;
  }
}

conectarBusqueda($('dentro-buscar'), (q) => {
  estado.q = q;
  cargarDentro();
});

// ---------------------------------------------------------------- anulación (HU-35)
const dialogoAnular = $('dialogo-anular');
const campoMotivo = $('anular-motivo');

function abrirAnulacion(m, origen) {
  estado.anulando = m;
  limpiarErrores($('form-anular'));
  mostrarAlerta($('anular-alerta'), '');
  $('dialogo-anular-titulo').textContent = `Anular entrada · ${m.vehiculo.placa}`;
  campoMotivo.value = '';
  abrirDialogo(dialogoAnular, { origen, foco: campoMotivo });
}

$('form-anular').addEventListener('submit', async (e) => {
  e.preventDefault();
  const motivo = campoMotivo.value.trim();
  if (
    !marcarCampo(
      campoMotivo,
      motivo.length < 10 || motivo.length > 200
        ? 'El motivo debe tener entre 10 y 200 caracteres.'
        : ''
    )
  )
    return campoMotivo.focus();
  const boton = $('anular-guardar');
  botonCargando(boton, true, 'Anulando…');
  try {
    await anularMovimiento(estado.anulando.idMovimiento, motivo);
    mostrarAviso(`Entrada de ${estado.anulando.vehiculo.placa} anulada`, 'success');
    cerrarDialogo(dialogoAnular);
    cargarCeldas();
    consulta?.ahora();
  } catch (error) {
    if (error.status === 401) return;
    if (error.code === 'VALIDACION') pintarErroresApi(error, { motivo: 'anular-motivo' });
    // SOLO_ADMIN_ANULA, MOVIMIENTO_NO_ANULABLE…
    else mostrarAlerta($('anular-alerta'), error.message, 'error');
  } finally {
    botonCargando(boton, false);
  }
});

// ---------------------------------------------------------------- sede, puertas y arranque
async function elegirSede(idParqueadero) {
  estado.idParqueadero = idParqueadero;
  $('movimientos-subtitulo').textContent =
    `// Caseta · ${sedeActual()?.nombre ?? ''} · hora del servidor`;
  try {
    const [entrada, salida] = await Promise.all([
      listarPuertas(idParqueadero, { uso: 'entrada', estado: 'activo' }),
      listarPuertas(idParqueadero, { uso: 'salida', estado: 'activo' }),
    ]);
    llenarSelect(
      $('entrada-puerta'),
      entrada.map((p) => [p.idPuerta, p.nombre])
    );
    llenarSelect(
      $('salida-puerta'),
      salida.map((p) => [p.idPuerta, p.nombre])
    );
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
  }
  cargarCeldas();
  consulta?.ahora();
}

$('sede').addEventListener('change', (e) => elegirSede(Number(e.target.value)));

let consulta = null;

async function iniciar() {
  mostrar(formEntrada, puede.registrar);
  mostrar($('form-buscar'), puede.registrar);
  try {
    ponerPicoPlaca($('pico-placa-hoy'), await restriccionHoy());
  } catch {
    // El aviso es informativo.
  }
  try {
    estado.sedes = (await listarParqueaderos({ estado: 'activo', limit: 100 })).data;
  } catch (error) {
    if (error.status !== 401) mostrarAviso(error.message, 'error');
    return;
  }
  llenarSelect(
    $('sede'),
    estado.sedes.map((p) => [p.idParqueadero, p.nombre])
  );
  mostrar($('sede-campo'), estado.sedes.length > 1);
  if (estado.sedes[0]) await elegirSede(estado.sedes[0].idParqueadero);
  consulta = consultarCada(cargarDentro, 10000);
}

// ---------------------------------------------------------------- lectura de placa precargada (spec 014: HU-59)
const CADA_LECTURA_MS = 5000;

/** Muestra (o esconde) la lectura pendiente más reciente de la puerta del panel `entrada` o `salida`. */
function ponerLectura(panel, lectura) {
  const caja = $(`${panel}-lectura`);
  const anterior = estado.lecturas[panel];
  // Una lectura que el operador ya usó se conserva hasta registrar el movimiento.
  if (anterior?.usada && lectura?.idLectura === anterior.idLectura) return;
  estado.lecturas[panel] = lectura ? { ...lectura, usada: false } : null;
  mostrar(caja, Boolean(lectura));
  if (!lectura) return;
  caja.querySelector('.js-texto').textContent = lectura.dudosa
    ? `Lectura dudosa en ${lectura.puerta.nombre}: ${lectura.placa} (${lectura.confianza} %). Revísela antes de usarla.`
    : `Placa leída en ${lectura.puerta.nombre}: ${lectura.placa} (${lectura.confianza} %).`;
  caja.classList.toggle('molecule-alert--info', !lectura.dudosa);
  caja.classList.toggle('molecule-alert--error', lectura.dudosa);
  mostrar(caja.querySelector('.js-confirmar-etiqueta'), lectura.dudosa);
  $(`${panel}-confirmar-lectura`).checked = false;
}

async function consultarLecturas() {
  for (const panel of ['entrada', 'salida']) {
    const idPuerta = Number($(`${panel}-puerta`).value);
    ponerLectura(panel, idPuerta ? await lecturaPendiente(idPuerta) : null);
  }
}

for (const panel of ['entrada', 'salida']) {
  const caja = $(`${panel}-lectura`);
  caja.querySelector('.js-usar').addEventListener('click', () => {
    const lectura = estado.lecturas[panel];
    if (!lectura) return;
    lectura.usada = true;
    if (panel === 'entrada') {
      campoPlaca.value = lectura.placa;
      campoPlaca.dispatchEvent(new Event('change'));
      campoPlaca.focus();
    } else {
      $('salida-buscar').value = lectura.placa;
      $('form-buscar').requestSubmit();
    }
  });
  caja.querySelector('.js-descartar').addEventListener('click', async () => {
    const lectura = estado.lecturas[panel];
    if (!lectura) return;
    try {
      await descartarLectura(lectura.idLectura);
      estado.lecturas[panel] = null;
      mostrar(caja, false);
      mostrarAviso(`Lectura de ${lectura.placa} descartada`, 'success');
    } catch (error) {
      if (error.status !== 401) mostrarAviso(error.message, 'error');
    }
  });
  $(`${panel}-puerta`).addEventListener('change', () => consultarLecturas().catch(() => {}));
}

if (marco?.permitido) {
  iniciar();
  if (tienePermiso('lecturas.ver')) consultarCada(consultarLecturas, CADA_LECTURA_MS);
}
