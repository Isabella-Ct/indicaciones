// Pruebas de integración de los reportes (spec 015: HU-63, HU-64, HU-65). Los datos se crean en octubre de 2026, un mes
// que ninguna otra suite usa (research R-08), con el reloj fijado y en una sede propia:
// - carro A: sábado 3/10 08:00–10:15 (135 min, $ 9.000, efectivo) y domingo 4/10 09:00–10:00 ($ 4.000, tarjeta);
// - moto B: domingo 4/10 12:00–13:00 ($ 2.000, efectivo);
// - carro C: sábado 10/10 14:00–15:00 ($ 4.000, efectivo), factura anulada;
// - carro D: domingo 11/10, entrada anulada;
// - membresía «Mensual carro» del 10/10 ($ 180.000, tarjeta); incidencia del 10/10; rechazo por pico y placa del lunes 5/10.
const { pool } = require('../../src/config/database');
const { app, request, tokenDe, auth } = require('../setup/helpers');
const { placaAleatoria, crearVehiculo } = require('../setup/infraestructura');
const { crearSede, fijarReloj } = require('../setup/sede');
const { estadia, crearCliente } = require('../setup/cobro');

const OCTUBRE = 'desde=2026-10-01&hasta=2026-10-31';
const AHORA = '2026-10-31T20:00:00-05:00';

let admin;
let operador;
let supervisor;
let cliente;
let sede;
const datos = {};

beforeAll(async () => {
  [admin, operador, supervisor, cliente] = await Promise.all([tokenDe('admin'), tokenDe('operador'), tokenDe('supervisor'), tokenDe('cliente')]);
  sede = await crearSede(admin, { carros: 3, motos: 1 });
  const pagar = (idMovimiento, pago) => request(app).post('/api/v1/pagos').set(auth(operador)).send({ idMovimiento, ...pago });

  datos.placaA = placaAleatoria();
  const a1 = await estadia(sede, operador, { minutos: 135, placa: datos.placaA, inicio: '2026-10-03T08:00:00-05:00' });
  await pagar(a1.idMovimiento, { metodo: 'efectivo', valorRecibido: 10000 });
  const a2 = await estadia(sede, operador, { minutos: 60, placa: datos.placaA, inicio: '2026-10-04T09:00:00-05:00' });
  await pagar(a2.idMovimiento, { metodo: 'tarjeta', referencia: 'AUT-1001' });
  datos.placaB = placaAleatoria('moto');
  const b = await estadia(sede, operador, { minutos: 60, tipo: 'moto', placa: datos.placaB, inicio: '2026-10-04T12:00:00-05:00' });
  await pagar(b.idMovimiento, { metodo: 'efectivo', valorRecibido: 2000 });
  const c = await estadia(sede, operador, { minutos: 60, inicio: '2026-10-10T14:00:00-05:00' });
  const facturaC = await pagar(c.idMovimiento, { metodo: 'efectivo', valorRecibido: 4000 });
  datos.anulada = facturaC.body.data.factura.numero;
  await request(app).patch(`/api/v1/facturas/${facturaC.body.data.factura.idFactura}/anulacion`).set(auth(admin)).send({ motivo: 'Cobro duplicado de prueba' });

  fijarReloj('2026-10-11T09:00:00-05:00');
  datos.placaD = placaAleatoria();
  const d = await request(app).post('/api/v1/movimientos').set(auth(operador)).send({ placa: datos.placaD, tipo: 'carro', idPuerta: sede.puertas.mixta });
  await request(app).patch(`/api/v1/movimientos/${d.body.data.idMovimiento}/anulacion`).set(auth(admin)).send({ motivo: 'Entrada registrada por error' });

  fijarReloj('2026-10-10T16:00:00-05:00');
  const titular = await crearCliente();
  const v = await crearVehiculo();
  await pool.query('UPDATE vehiculo SET id_propietario = ? WHERE id_vehiculo = ?', [titular.idUsuario, v.id]);
  datos.titular = titular;
  const [[plan]] = await pool.query("SELECT id_plan FROM plan_membresia WHERE nombre = 'Mensual carro'");
  await request(app).post('/api/v1/membresias').set(auth(operador)).send({ idVehiculo: v.id, idPlan: plan.id_plan, pago: { metodo: 'tarjeta', referencia: 'AUT-2002' } });
  const i = await request(app).post('/api/v1/incidencias').set(auth(operador)).send({ tipo: 'rayon', placa: datos.placaA, fechaHoraEvento: '2026-10-10T15:30', descripcion: 'Rayón en la puerta trasera' });
  datos.incidencia = i.body.data.codigo;

  // Lunes 5/10 a las 08:00: los carros terminados en 6 tienen pico y placa en la semilla.
  fijarReloj('2026-10-05T08:00:00-05:00');
  datos.rechazada = `${placaAleatoria().slice(0, 5)}6`;
  await request(app).post('/api/v1/movimientos').set(auth(operador)).send({ placa: datos.rechazada, tipo: 'carro', idPuerta: sede.puertas.mixta });
  datos.restringida = (await crearVehiculo()).placa.slice(0, 5) + '9';
  await pool.query("INSERT INTO vehiculo (placa, tipo, color, marca, modelo, estado) VALUES (?, 'carro', 'Gris', 'Prueba', 2024, 'activo')", [datos.restringida]);
  jest.restoreAllMocks();
});
beforeEach(() => fijarReloj(AHORA));
afterEach(() => jest.restoreAllMocks());

const api = (ruta, token = admin) => request(app).get(`/api/v1/reportes${ruta}`).set(auth(token));
const archivo = (ruta, token = admin) =>
  api(ruta, token)
    .buffer(true)
    .parse((r, cb) => {
      const partes = [];
      r.on('data', (p) => partes.push(p));
      r.on('end', () => cb(null, Buffer.concat(partes)));
    });

// ====================================================================== HU-63
describe('HU-63 Generar reportes operativos', () => {
  test('HU-63 E1 usuarios con sus datos y sin la contraseña; exportación a CSV y PDF', async () => {
    const res = await api('/usuarios?limit=100');
    expect(res.status).toBe(200);
    expect(res.body.data.columnas.map((c) => c.clave)).toEqual(['codigo', 'documento', 'nombre', 'correo', 'celular', 'rol', 'estado', 'autorizaDatos', 'registro']);
    expect(res.body.data.filas.find((u) => u.documento === 'CC 1000000004')).toMatchObject({ nombre: 'Andrea Salcedo Ríos', rol: 'Cliente', estado: 'activo' });
    expect(JSON.stringify(res.body)).not.toMatch(/contrasena|\$2[aby]\$/i);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 100 });

    const csv = await archivo('/usuarios?formato=csv');
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(csv.headers['content-disposition']).toBe('attachment; filename="reporte-usuarios.csv"');
    const texto = csv.body.toString('utf8');
    expect(texto.split('\r\n')[0]).toBe('﻿Código;Documento;Nombre;Correo;Celular;Rol;Estado;Autoriza datos;Registro');
    expect(texto).toContain('andrea.salcedo@correo.co');
    expect(texto).not.toMatch(/\$2[aby]\$/);
    const pdf = await archivo('/usuarios?formato=pdf');
    expect(pdf.headers['content-type']).toBe('application/pdf');
    expect(pdf.body.subarray(0, 4).toString()).toBe('%PDF');
  });

  test('HU-63 E2 vehículos con su propietario', async () => {
    const texto = (await archivo('/vehiculos?formato=csv')).body.toString('utf8');
    expect(texto).toContain(`${datos.placaA};carro;Sin registrar;`);
    expect(texto).toMatch(/ABC123;carro;Chevrolet;2018;Rojo;activo;Andrea Salcedo Ríos;CC 1000000004/);
    expect(texto).toContain(`${datos.placaA};carro;Sin registrar;2026;Sin registrar;activo;Ocasional;`);
  });

  test('HU-63 E3 entradas y salidas del rango con fecha, hora, placa, puerta y celda (sin anuladas)', async () => {
    const entradas = await api(`/entradas?${OCTUBRE}&limit=100`);
    expect(entradas.status).toBe(200);
    expect(entradas.body.data.periodo).toEqual({ desde: '2026-10-01', hasta: '2026-10-31' });
    const placas = entradas.body.data.filas.map((f) => f.placa);
    expect(placas).toEqual([datos.placaA, datos.placaA, datos.placaB, expect.any(String)]);
    expect(placas).not.toContain(datos.placaD);
    expect(entradas.body.data.filas[0]).toMatchObject({ fecha: '2026-10-03', hora: '08:00', placa: datos.placaA, puerta: 'Principal', celda: 'C-01' });
    const salidas = await api(`/salidas?${OCTUBRE}`);
    expect(salidas.body.data.filas[0]).toMatchObject({ fecha: '2026-10-03', hora: '10:15', placa: datos.placaA, puerta: 'Principal', celda: 'C-01', minutos: 135 });
    expect(salidas.body.data.resumen.total).toBe(4);
  });

  test('HU-63 E4 incidencias con código, tipo, vehículo, fecha y estado', async () => {
    const res = await api(`/incidencias?${OCTUBRE}`);
    expect(res.body.data.filas).toEqual([{ codigo: datos.incidencia, tipo: 'Rayón', placa: datos.placaA, fecha: '2026-10-10', hora: '15:30', estado: 'abierta' }]);
  });

  test('HU-63 E5 Operador o Cliente → 403; exportar sin reportes.exportar → 403; rangos inválidos → 422', async () => {
    expect((await api('/usuarios', operador)).status).toBe(403);
    expect((await api('/usuarios', cliente)).status).toBe(403);
    // El Supervisor de turno de la semilla tiene reportes.ver pero no reportes.exportar.
    expect((await api('/usuarios', supervisor)).status).toBe(200);
    expect((await api('/usuarios?formato=csv', supervisor)).status).toBe(403);
    expect((await api('/entradas')).status).toBe(422);
    const invertido = await api('/entradas?desde=2026-10-31&hasta=2026-10-01');
    expect(invertido.body.error.details).toEqual([{ campo: 'hasta', mensaje: 'La fecha hasta debe ser igual o posterior a desde.' }]);
    expect((await api('/entradas?desde=2025-01-01&hasta=2026-10-31')).status).toBe(422);
    expect((await api('/usuarios?formato=xls')).status).toBe(422);
  });
});

// ====================================================================== HU-65
describe('HU-65 Generar el reporte financiero', () => {
  test('HU-65 E1 y E2 total, número, promedio y distribuciones sin la anulada, que se lista aparte', async () => {
    const res = await api(`/ingresos?${OCTUBRE}`);
    expect(res.status).toBe(200);
    expect(res.body.data.resumen).toEqual({
      total: 195000,
      numero: 4,
      promedio: 48750,
      porMetodo: { efectivo: { numero: 2, total: 11000 }, tarjeta: { numero: 2, total: 184000 } },
      porTipoVehiculo: { carro: { numero: 3, total: 193000 }, moto: { numero: 1, total: 2000 } },
      porConcepto: { servicio: { numero: 3, total: 15000 }, membresia: { numero: 1, total: 180000 } },
    });
    expect(res.body.data.anuladas.map((f) => f.numero)).toEqual([datos.anulada]);
  });

  test('HU-65 E3 el CSV tiene una fila por factura con número, fecha, concepto, método y valor', async () => {
    const csv = await archivo(`/ingresos?${OCTUBRE}&formato=csv`);
    // Sin trim(): quitaría también el BOM del inicio.
    const lineas = csv.body.toString('utf8').replace(/\r\n$/, '').split('\r\n');
    expect(lineas[0]).toBe('﻿Número;Fecha;Hora;Concepto;Método;Vehículo;Placa;Valor;Estado');
    expect(lineas).toHaveLength(6);
    expect(lineas[1]).toMatch(new RegExp(`^FV-\\d{6};2026-10-03;10:15;servicio;efectivo;carro;${datos.placaA};9000;emitida$`));
    expect(lineas.some((l) => l.startsWith(`${datos.anulada};`) && l.endsWith(';anulada'))).toBe(true);
    expect(csv.headers['content-disposition']).toBe('attachment; filename="reporte-ingresos-2026-10-01-2026-10-31.csv"');
  });
});

// ====================================================================== HU-64
describe('HU-64 Generar reportes de ocupación y uso', () => {
  test('HU-64 E1 vehículos registrados con pico y placa el lunes y los intentos rechazados', async () => {
    const res = await api('/restringidos?fecha=2026-10-05');
    expect(res.status).toBe(200);
    const placas = res.body.data.filas.map((f) => f.placa);
    expect(placas).toContain(datos.restringida);
    expect(placas.every((p) => /[69]$/.test(p) || res.body.data.filas.find((f) => f.placa === p).tipo === 'moto')).toBe(true);
    expect(res.body.data.resumen.total).toBe(res.body.data.filas.length);
    expect(res.body.data.rechazos.map((r) => r.placa)).toContain(datos.rechazada);
    expect(res.body.data.resumen.rechazados).toBe(res.body.data.rechazos.length);
    expect((await api('/restringidos?fecha=2026-02-30')).status).toBe(422);
  });

  test('HU-64 E2 celdas ocupadas por tipo en un día con el porcentaje', async () => {
    const res = await api('/ocupacion-diaria?fecha=2026-10-04');
    const [carro, moto] = res.body.data.filas;
    expect(carro).toMatchObject({ tipo: 'carro', ocupadas: 1, movimientos: 1 });
    expect(moto).toMatchObject({ tipo: 'moto', ocupadas: 1 });
    expect(carro.porcentaje).toBe(Math.round((1 / carro.celdas) * 100));
  });

  test('HU-64 E3 top 10 de celdas y vehículos por movimientos y horas', async () => {
    const vehiculos = await api(`/vehiculos-top?${OCTUBRE}`);
    expect(vehiculos.body.data.filas[0]).toEqual({ placa: datos.placaA, tipo: 'carro', propietario: 'Ocasional', movimientos: 2, horas: 3.3 });
    const celdas = await api(`/celdas-top?${OCTUBRE}`);
    expect(celdas.body.data.filas[0]).toMatchObject({ celda: 'C-01', tipo: 'carro', movimientos: 3 });
    expect(celdas.body.data.filas.length).toBeLessThanOrEqual(10);
  });

  test('HU-64 E4 ocupación promedio por día de la semana y hora (tabla de calor)', async () => {
    const res = await api(`/horas-pico?${OCTUBRE}`);
    expect(res.status).toBe(200);
    expect(res.body.data.calor).toHaveLength(168);
    // Sábados de octubre: 5; solo el 3/10 a las 08:30 había un vehículo.
    expect(res.body.data.calor.find((c) => c.diaSemana === 6 && c.hora === 8).promedio).toBe(0.2);
    expect(res.body.data.filas).toHaveLength(24);
    expect(res.body.data.filas[8]).toMatchObject({ hora: '08:00', sabado: 0.2 });
    expect((await api('/horas-pico?desde=2026-06-01&hasta=2026-10-31')).body.error.details[0].mensaje).toBe('El rango admite máximo 92 días.');
    const pdf = await archivo(`/horas-pico?${OCTUBRE}&formato=pdf`);
    expect(pdf.body.subarray(0, 4).toString()).toBe('%PDF');
  });
});
