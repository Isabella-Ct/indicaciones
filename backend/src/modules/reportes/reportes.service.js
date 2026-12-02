// Reportes e indicadores (spec 015): RF-REP-01..14, RN-30. Cada reporte devuelve la forma común
// { titulo, periodo?, columnas, filas, resumen?, ... } (research R-01), que el controlador entrega en JSON, CSV o PDF.
// Los listados en JSON se paginan; al exportar se incluyen todas las filas hasta 10.000.
const repositorio = require('./reportes.repository');
const restriccionesRepositorio = require('../../models/restriccion-placa.model');
const festivos = require('../festivos/festivos.service');
const reloj = require('../../utils/reloj');
const { aLimites, meta } = require('../../utils/paginacion');
const { enBogota, nombreDia } = require('../../utils/fechas');
const { digitoEvaluado, vigenteEn, motivo } = require('../../services/reglas/restricciones.reglas');
const { TIPOS: TIPOS_INCIDENCIA } = require('../incidencias/incidencias.reglas');
const { rango, periodo, tablaDeCalor, resumirIngresos, porcentaje } = require('./reportes.reglas');

const MAXIMO_EXPORTAR = 10000;
const TIPOS = ['carro', 'moto'];

const col = (clave, titulo) => ({ clave, titulo });
const dia = (fecha) => enBogota(fecha).fecha;
const hora = (fecha) => enBogota(fecha).hora.slice(0, 5);
const horas = (minutos) => Math.round((Number(minutos ?? 0) / 60) * 10) / 10;
const siNo = (v) => (v ? 'Sí' : 'No');

/** Límites del listado: la página pedida o, al exportar, todas las filas (hasta 10.000). */
const limitesDe = (filtros, exportar) => (exportar ? { limit: MAXIMO_EXPORTAR, offset: 0 } : aLimites(filtros));

/** Arma un listado paginado con la forma común. */
function listado({ titulo, columnas, filas, total, filtros, exportar, periodoReporte }) {
  return {
    titulo,
    ...(periodoReporte ? { periodo: periodoReporte } : {}),
    columnas,
    filas,
    resumen: { total },
    ...(exportar ? {} : { meta: meta(filtros, total) }),
  };
}

const delRango = ({ desde, hasta }) => ({ desde, hasta });

// ---------------------------------------------------------------- HU-63
/** RF-REP-01: todos los datos del usuario excepto los de autenticación. */
async function usuarios(filtros, { exportar } = {}) {
  const { filas, total } = await repositorio.usuarios(limitesDe(filtros, exportar));
  return listado({
    titulo: 'Usuarios',
    columnas: [col('codigo', 'Código'), col('documento', 'Documento'), col('nombre', 'Nombre'), col('correo', 'Correo'), col('celular', 'Celular'), col('rol', 'Rol'), col('estado', 'Estado'), col('autorizaDatos', 'Autoriza datos'), col('registro', 'Registro')],
    filas: filas.map((u) => ({
      codigo: u.id_usuario,
      documento: `${u.tipo_documento} ${u.numero_documento}`,
      nombre: u.nombre_completo,
      correo: u.correo,
      celular: u.celular,
      rol: u.rol,
      estado: u.estado,
      autorizaDatos: siNo(u.acepta_tratamiento_datos),
      registro: dia(u.created_at),
    })),
    total,
    filtros,
    exportar,
  });
}

/** RF-REP-02: cada vehículo con su propietario. */
async function vehiculos(filtros, { exportar } = {}) {
  const { filas, total } = await repositorio.vehiculos(limitesDe(filtros, exportar));
  return listado({
    titulo: 'Vehículos',
    columnas: [col('placa', 'Placa'), col('tipo', 'Tipo'), col('marca', 'Marca'), col('modelo', 'Modelo'), col('color', 'Color'), col('estado', 'Estado'), col('propietario', 'Propietario'), col('documento', 'Documento')],
    filas: filas.map((v) => ({ placa: v.placa, tipo: v.tipo, marca: v.marca, modelo: v.modelo, color: v.color, estado: v.estado, propietario: v.propietario ?? 'Ocasional', documento: v.documento ?? '' })),
    total,
    filtros,
    exportar,
  });
}

/** RF-REP-03: entradas del rango. */
async function entradas(filtros, { exportar } = {}) {
  const { filas, total } = await repositorio.entradas(rango(filtros), limitesDe(filtros, exportar));
  return listado({
    titulo: 'Entradas',
    periodoReporte: delRango(filtros),
    columnas: [col('fecha', 'Fecha'), col('hora', 'Hora'), col('placa', 'Placa'), col('tipo', 'Tipo'), col('puerta', 'Puerta'), col('celda', 'Celda'), col('ticket', 'Ticket')],
    filas: filas.map((m) => ({ fecha: dia(m.fecha), hora: hora(m.fecha), placa: m.placa, tipo: m.tipo, puerta: m.puerta, celda: m.celda, ticket: m.ticket ?? '' })),
    total,
    filtros,
    exportar,
  });
}

/** RF-REP-03: salidas del rango con el tiempo de estadía. */
async function salidas(filtros, { exportar } = {}) {
  const { filas, total } = await repositorio.salidas(rango(filtros), limitesDe(filtros, exportar));
  return listado({
    titulo: 'Salidas',
    periodoReporte: delRango(filtros),
    columnas: [col('fecha', 'Fecha'), col('hora', 'Hora'), col('placa', 'Placa'), col('tipo', 'Tipo'), col('puerta', 'Puerta'), col('celda', 'Celda'), col('minutos', 'Minutos')],
    filas: filas.map((m) => ({ fecha: dia(m.fecha), hora: hora(m.fecha), placa: m.placa, tipo: m.tipo, puerta: m.puerta, celda: m.celda, minutos: m.minutos })),
    total,
    filtros,
    exportar,
  });
}

/** RF-REP-04: incidencias del rango. */
async function incidencias(filtros, { exportar } = {}) {
  const { filas, total } = await repositorio.incidencias(rango(filtros), limitesDe(filtros, exportar));
  return listado({
    titulo: 'Incidencias',
    periodoReporte: delRango(filtros),
    columnas: [col('codigo', 'Código'), col('tipo', 'Tipo'), col('placa', 'Vehículo'), col('fecha', 'Fecha'), col('hora', 'Hora'), col('estado', 'Estado')],
    filas: filas.map((i) => ({ codigo: i.codigo, tipo: TIPOS_INCIDENCIA[i.tipo] ?? i.tipo, placa: i.placa, fecha: dia(i.fecha), hora: hora(i.fecha), estado: i.estado })),
    total,
    filtros,
    exportar,
  });
}

// ---------------------------------------------------------------- HU-64
const fechaDe = (filtros) => filtros.fecha ?? enBogota(reloj.ahora()).fecha;

/** RF-REP-06: vehículos registrados con pico y placa ese día y los intentos rechazados. */
async function restringidos(filtros) {
  const fecha = fechaDe(filtros);
  const diaSemana = enBogota(new Date(`${fecha}T12:00:00-05:00`)).diaSemana;
  // spec 016 (HU-68): en un festivo activo nadie está restringido.
  const festivo = await festivos.activoEn(fecha);
  const delDia = festivo ? [] : (await restriccionesRepositorio.activasDeDia(diaSemana)).filter((r) => vigenteEn(r, fecha));
  const filas = [];
  for (const v of await repositorio.vehiculosActivos()) {
    const r = delDia.find((x) => x.tipoVehiculo === v.tipo && x.digitos.includes(digitoEvaluado(v.placa, x.posicionDigito)));
    if (r) filas.push({ placa: v.placa, tipo: v.tipo, propietario: v.propietario ?? 'Ocasional', franja: `${r.horaInicio}–${r.horaFin}`, restriccion: motivo(r) });
  }
  const rechazos = (await repositorio.rechazos(rango({ desde: fecha, hasta: fecha }))).map((x) => ({ hora: hora(x.fecha), placa: x.placa, tipo: x.tipo, puerta: x.puerta, motivo: x.motivo }));
  return {
    titulo: `Vehículos restringidos el ${nombreDia(diaSemana)} ${fecha}${festivo ? ` (festivo: ${festivo.nombre})` : ''}`,
    periodo: { desde: fecha, hasta: fecha },
    columnas: [col('placa', 'Placa'), col('tipo', 'Tipo'), col('propietario', 'Propietario'), col('franja', 'Franja'), col('restriccion', 'Restricción')],
    filas,
    resumen: { total: filas.length, rechazados: rechazos.length, festivo: festivo ? festivo.nombre : null },
    rechazos,
  };
}

/** RF-REP-07: celdas ocupadas ese día por tipo y su porcentaje. */
async function ocupacionDiaria(filtros) {
  const fecha = fechaDe(filtros);
  const base = await repositorio.celdasPorTipo();
  const usadas = await repositorio.celdasUsadas(rango({ desde: fecha, hasta: fecha }));
  const filas = TIPOS.map((tipo) => {
    const total = base[tipo]?.total ?? 0;
    const ocupadas = usadas[tipo]?.usadas ?? 0;
    return { tipo, celdas: total, ocupadas, movimientos: usadas[tipo]?.movimientos ?? 0, porcentaje: porcentaje(ocupadas, total) };
  });
  return {
    titulo: `Celdas ocupadas el ${fecha}`,
    periodo: { desde: fecha, hasta: fecha },
    columnas: [col('tipo', 'Tipo'), col('celdas', 'Celdas'), col('ocupadas', 'Ocupadas'), col('movimientos', 'Movimientos'), col('porcentaje', 'Ocupación (%)')],
    filas,
    resumen: { total: filas.reduce((s, f) => s + f.ocupadas, 0) },
  };
}

/** RF-REP-08: top 10 de celdas. */
async function celdasTop(filtros) {
  const filas = await repositorio.celdasTop({ ...rango(filtros), ahora: reloj.ahora() });
  return {
    titulo: 'Celdas más usadas',
    periodo: delRango(filtros),
    columnas: [col('celda', 'Celda'), col('tipo', 'Tipo'), col('parqueadero', 'Parqueadero'), col('movimientos', 'Movimientos'), col('horas', 'Horas')],
    filas: filas.map((c) => ({ celda: c.celda, tipo: c.tipo, parqueadero: c.parqueadero, movimientos: Number(c.movimientos), horas: horas(c.minutos) })),
    resumen: { total: filas.length },
  };
}

/** RF-REP-08: top 10 de vehículos frecuentes. */
async function vehiculosTop(filtros) {
  const filas = await repositorio.vehiculosTop({ ...rango(filtros), ahora: reloj.ahora() });
  return {
    titulo: 'Vehículos frecuentes',
    periodo: delRango(filtros),
    columnas: [col('placa', 'Placa'), col('tipo', 'Tipo'), col('propietario', 'Propietario'), col('movimientos', 'Movimientos'), col('horas', 'Horas')],
    filas: filas.map((v) => ({ placa: v.placa, tipo: v.tipo, propietario: v.propietario ?? 'Ocasional', movimientos: Number(v.movimientos), horas: horas(v.minutos) })),
    resumen: { total: filas.length },
  };
}

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

/** RF-REP-09: promedio de vehículos dentro por día de la semana y hora (tabla de calor 7 × 24). */
async function horasPico(filtros) {
  const movimientos = await repositorio.movimientosDelRango(rango(filtros));
  const base = await repositorio.celdasPorTipo();
  const totalCeldas = TIPOS.reduce((s, t) => s + (base[t]?.total ?? 0), 0);
  const calor = tablaDeCalor(movimientos, { desde: filtros.desde, hasta: filtros.hasta, ahora: reloj.ahora(), totalCeldas });
  const filas = Array.from({ length: 24 }, (_, h) => {
    const fila = { hora: `${String(h).padStart(2, '0')}:00` };
    DIAS.forEach((d, i) => {
      fila[d] = calor.find((c) => c.diaSemana === i + 1 && c.hora === h).promedio;
    });
    return fila;
  });
  return {
    titulo: 'Horas y días pico (vehículos dentro en promedio)',
    periodo: delRango(filtros),
    columnas: [col('hora', 'Hora'), ...DIAS.map((d, i) => col(d, nombreDia(i + 1)))],
    filas,
    calor,
    resumen: { totalCeldas },
  };
}

// ---------------------------------------------------------------- HU-65
/** RF-REP-10..12: ingresos del rango sin las anuladas (que van aparte); una fila por factura. */
async function ingresos(filtros) {
  const facturas = await repositorio.facturas({ ...rango(filtros), limite: MAXIMO_EXPORTAR });
  const aFila = (f) => ({ numero: f.numero, fecha: dia(f.fecha), hora: hora(f.fecha), concepto: f.concepto, metodo: f.metodo ?? '', tipoVehiculo: f.tipo_vehiculo ?? '', placa: f.placa ?? '', valor: f.total, estado: f.estado });
  const emitidas = facturas.filter((f) => f.estado === 'emitida');
  const anuladas = facturas.filter((f) => f.estado === 'anulada');
  return {
    titulo: 'Reporte financiero',
    periodo: delRango(filtros),
    columnas: [col('numero', 'Número'), col('fecha', 'Fecha'), col('hora', 'Hora'), col('concepto', 'Concepto'), col('metodo', 'Método'), col('tipoVehiculo', 'Vehículo'), col('placa', 'Placa'), col('valor', 'Valor'), col('estado', 'Estado')],
    filas: facturas.map(aFila),
    resumen: resumirIngresos(emitidas.map((f) => ({ total: f.total, metodo: f.metodo, tipoVehiculo: f.tipo_vehiculo, concepto: f.concepto }))),
    anuladas: anuladas.map(aFila),
  };
}

// ---------------------------------------------------------------- HU-66
/** RF-REP-13, RF-REP-14: indicadores del periodo (0 sin datos); ocupación, membresías e incidencias «ahora». */
async function indicadores({ periodo: clave = 'hoy' }) {
  const ahora = reloj.ahora();
  const p = periodo(clave, ahora);
  const hoy = periodo('hoy', ahora);
  const mes = periodo('mes', ahora);
  const base = await repositorio.celdasPorTipo();
  const conteos = await repositorio.conteos({ ...rango(p), hoy: rango(hoy), mes: rango(mes) });
  return {
    periodo: p,
    ocupacionActual: TIPOS.map((tipo) => {
      const { total = 0, ocupadas = 0 } = base[tipo] ?? {};
      return { tipo, ocupadas, total, porcentaje: porcentaje(ocupadas, total) };
    }),
    ...conteos,
  };
}

module.exports = { usuarios, vehiculos, entradas, salidas, incidencias, restringidos, ocupacionDiaria, celdasTop, vehiculosTop, horasPico, ingresos, indicadores };
