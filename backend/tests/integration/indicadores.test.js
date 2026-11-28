// Pruebas de integración del tablero de indicadores (spec 015: HU-66). Los datos son de septiembre de 2026 (ninguna otra
// suite los usa) con el reloj fijado el sábado 26/09/2026 a las 18:00; agosto queda vacío para el caso «sin datos».
const { app, request, tokenDe, auth } = require('../setup/helpers');
const { crearSede, fijarReloj } = require('../setup/sede');
const { estadia } = require('../setup/cobro');

const AHORA = '2026-09-26T18:00:00-05:00';

let admin;
let operador;
beforeAll(async () => {
  [admin, operador] = await Promise.all([tokenDe('admin'), tokenDe('operador')]);
  const sede = await crearSede(admin, { carros: 2, motos: 1 });
  // Hoy (26/09): un carro de 60 min pagado ($ 4.000); el 12/09, otro de 90 min ($ 6.000).
  const hoy = await estadia(sede, operador, { minutos: 60, inicio: '2026-09-26T08:00:00-05:00' });
  await request(app).post('/api/v1/pagos').set(auth(operador)).send({ idMovimiento: hoy.idMovimiento, metodo: 'efectivo', valorRecibido: 4000 });
  const antes = await estadia(sede, operador, { minutos: 90, inicio: '2026-09-12T08:00:00-05:00' });
  await request(app).post('/api/v1/pagos').set(auth(operador)).send({ idMovimiento: antes.idMovimiento, metodo: 'tarjeta', referencia: 'AUT-3003' });
  jest.restoreAllMocks();
});
beforeEach(() => fijarReloj(AHORA));
afterEach(() => jest.restoreAllMocks());

const indicadores = (query = '', token = admin) => request(app).get(`/api/v1/indicadores${query}`).set(auth(token));

describe('HU-66 Consultar el tablero de indicadores', () => {
  test('HU-66 E1 ocupación actual por tipo, entradas y salidas, ingresos de hoy y del mes, estadía, membresías e incidencias', async () => {
    const res = await indicadores();
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      periodo: { clave: 'hoy', desde: '2026-09-26', hasta: '2026-09-26' },
      entradas: 1,
      salidas: 1,
      ingresos: 4000,
      ingresosHoy: 4000,
      ingresosMes: 10000,
      tiempoPromedioMinutos: 60,
      membresiasActivas: expect.any(Number),
      incidenciasAbiertas: expect.any(Number),
    });
    const [carro, moto] = res.body.data.ocupacionActual;
    expect(carro).toMatchObject({ tipo: 'carro', ocupadas: expect.any(Number), total: expect.any(Number) });
    expect(carro.porcentaje).toBe(carro.total ? Math.round((carro.ocupadas / carro.total) * 100) : 0);
    expect(moto.tipo).toBe('moto');
  });

  test('HU-66 E2 con «mes» y «semana» se recalculan para el periodo', async () => {
    const mes = await indicadores('?periodo=mes');
    expect(mes.body.data).toMatchObject({ periodo: { desde: '2026-09-01', hasta: '2026-09-30' }, entradas: 2, salidas: 2, ingresos: 10000, tiempoPromedioMinutos: 75 });
    const semana = await indicadores('?periodo=semana');
    expect(semana.body.data).toMatchObject({ periodo: { desde: '2026-09-21', hasta: '2026-09-27' }, entradas: 1 });
  });

  test('HU-66 E3 sin movimientos en el periodo (mes anterior: agosto) todo en 0 sin errores', async () => {
    const res = await indicadores('?periodo=mes_anterior');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ periodo: { clave: 'mes_anterior', desde: '2026-08-01', hasta: '2026-08-31' }, entradas: 0, salidas: 0, ingresos: 0, tiempoPromedioMinutos: 0 });
  });

  test('periodo inválido → 422; el Operador → 403', async () => {
    expect((await indicadores('?periodo=anio')).status).toBe(422);
    expect((await indicadores('', operador)).status).toBe(403);
  });
});
