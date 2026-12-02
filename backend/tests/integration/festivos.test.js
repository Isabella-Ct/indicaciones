// Pruebas de integración de festivos (spec 016: HU-67, HU-68, HU-69). La API externa Nager.Date se simula con un
// fetch falso (research R-08): las pruebas no dependen de la red. Fechas propias para no cruzarse con otras suites:
// - sincronización: año 2099 (la semilla solo trae 2026 y 2027);
// - pico y placa: lunes festivo 11/01/2027 (Reyes Magos) frente al lunes hábil 18/01/2027 (carros 6 y 9, 05:00–20:00);
// - festivos manuales: año 2098.
const { pool } = require('../../src/config/database');
const env = require('../../src/config/env');
const festivos = require('../../src/modules/festivos/festivos.service');
const { app, request, tokenDe, auth } = require('../setup/helpers');
const { placaAleatoria } = require('../setup/infraestructura');
const { crearSede, fijarReloj } = require('../setup/sede');

let admin;
let operador;
let cliente;
beforeAll(async () => {
  [admin, operador, cliente] = await Promise.all([tokenDe('admin'), tokenDe('operador'), tokenDe('cliente')]);
});
afterEach(() => jest.restoreAllMocks());

const api = (metodo, ruta, token = admin) => request(app)[metodo](`/api/v1${ruta}`).set(auth(token));

/** Respuesta simulada de Nager.Date. */
const responde = (cuerpo, status = 200) =>
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => cuerpo });
const festivo = (date, localName, cambios = {}) => ({ date, localName, name: localName, countryCode: 'CO', global: true, counties: null, types: ['Public'], ...cambios });

const delAnio = async (anio) =>
  (await pool.query("SELECT DATE_FORMAT(fecha, '%Y-%m-%d') AS fecha, nombre, fuente, estado FROM festivo WHERE YEAR(fecha) = ? ORDER BY fecha", [anio]))[0];
const fallos = async () => (await pool.query("SELECT COUNT(*) AS n FROM bitacora WHERE entidad = 'festivo' AND accion = 'fallo_sincronizacion'"))[0][0].n;

// ====================================================================== HU-67
describe('HU-67 Sincronizar los festivos con Nager.Date', () => {
  const NAGER_2099 = [
    festivo('2099-01-01', 'Año Nuevo'),
    festivo('2099-01-12', 'Día de los Reyes Magos'),
    festivo('2099-03-19', 'Día de San José'),
    festivo('2099-06-01', 'Fiesta regional', { global: false }),
  ];

  test('HU-67 E1 guarda los festivos nacionales con fecha y nombre y cuenta los agregados', async () => {
    const fetch = responde(NAGER_2099);
    const res = await api('post', '/festivos/sincronizacion').send({ anio: 2099 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ anio: 2099, recibidos: 3, agregados: 3, actualizados: 0, sinCambios: 0 });
    expect(fetch.mock.calls[0][0]).toBe(`${env.NAGER_URL}/PublicHolidays/2099/CO`);
    expect(await delAnio(2099)).toEqual([
      { fecha: '2099-01-01', nombre: 'Año Nuevo', fuente: 'nager', estado: 'activo' },
      { fecha: '2099-01-12', nombre: 'Día de los Reyes Magos', fuente: 'nager', estado: 'activo' },
      { fecha: '2099-03-19', nombre: 'Día de San José', fuente: 'nager', estado: 'activo' },
    ]);
  });

  test('HU-67 E2 sincronizar de nuevo no duplica ni cambia los manuales ni los desactivados', async () => {
    const manual = await api('post', '/festivos').send({ fecha: '2099-07-20', nombre: 'Día cívico local' });
    expect(manual.status).toBe(201);
    const [[sanJose]] = await pool.query("SELECT id_festivo FROM festivo WHERE fecha = '2099-03-19'");
    expect((await api('patch', `/festivos/${sanJose.id_festivo}/estado`).send({ estado: 'inactivo' })).status).toBe(200);

    responde([
      festivo('2099-01-01', 'Año Nuevo'),
      festivo('2099-01-12', 'Reyes Magos'),
      festivo('2099-03-19', 'Día de San José'),
      festivo('2099-07-20', 'Día de la Independencia'),
    ]);
    const res = await api('post', '/festivos/sincronizacion').send({ anio: 2099 });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ anio: 2099, recibidos: 4, agregados: 0, actualizados: 1, sinCambios: 3 });
    expect(await delAnio(2099)).toEqual([
      { fecha: '2099-01-01', nombre: 'Año Nuevo', fuente: 'nager', estado: 'activo' },
      { fecha: '2099-01-12', nombre: 'Reyes Magos', fuente: 'nager', estado: 'activo' },
      { fecha: '2099-03-19', nombre: 'Día de San José', fuente: 'nager', estado: 'inactivo' },
      { fecha: '2099-07-20', nombre: 'Día cívico local', fuente: 'manual', estado: 'activo' },
    ]);
  });

  test('HU-67 E3 tiempo agotado, servicio caído o respuesta inesperada → 504/503/502 sin cambios y con el fallo registrado', async () => {
    const antes = await delAnio(2099);
    const fallosAntes = await fallos();
    const espera = env.NAGER_TIEMPO_ESPERA_MS;
    env.NAGER_TIEMPO_ESPERA_MS = 50;
    try {
      // Nunca contesta: el AbortController corta la espera.
      jest.spyOn(global, 'fetch').mockImplementation(
        (_url, { signal }) =>
          new Promise((_resolver, rechazar) =>
            signal.addEventListener('abort', () => rechazar(Object.assign(new Error('Se canceló la operación'), { name: 'AbortError' })))
          )
      );
      const tarde = await api('post', '/festivos/sincronizacion').send({ anio: 2099 });
      expect(tarde.status).toBe(504);
      expect(tarde.body).toMatchObject({ ok: false, error: { code: 'FESTIVOS_TIEMPO_AGOTADO' } });
    } finally {
      env.NAGER_TIEMPO_ESPERA_MS = espera;
    }
    jest.restoreAllMocks();

    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    const sinRed = await api('post', '/festivos/sincronizacion').send({ anio: 2099 });
    expect(sinRed.status).toBe(503);
    expect(sinRed.body.error.code).toBe('FESTIVOS_NO_DISPONIBLE');
    jest.restoreAllMocks();

    responde({ mensaje: 'error' }, 500);
    expect((await api('post', '/festivos/sincronizacion').send({ anio: 2099 })).body.error.code).toBe('FESTIVOS_NO_DISPONIBLE');
    jest.restoreAllMocks();

    responde({ type: 'https://tools.ietf.org/html/rfc9110#section-15.5.5' }, 404);
    const noExiste = await api('post', '/festivos/sincronizacion').send({ anio: 2099 });
    expect(noExiste.status).toBe(502);
    expect(noExiste.body.error.code).toBe('FESTIVOS_RESPUESTA_INVALIDA');
    jest.restoreAllMocks();

    responde([{ fecha: '2099-01-01' }]);
    const rara = await api('post', '/festivos/sincronizacion').send({ anio: 2099 });
    expect(rara.status).toBe(502);
    expect(rara.body.error.message).toBe('El servicio de festivos (Nager.Date) respondió con datos inesperados.');
    jest.restoreAllMocks();

    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, status: 200, json: async () => JSON.parse('<html>') });
    expect((await api('post', '/festivos/sincronizacion').send({ anio: 2099 })).status).toBe(502);

    expect(await delAnio(2099)).toEqual(antes);
    expect(await fallos()).toBe(fallosAntes + 6);
  });

  test('HU-67 E4 el Operador no sincroniza (403) y el año va de 2000 a 2100 (422)', async () => {
    const fetch = responde([]);
    expect((await api('post', '/festivos/sincronizacion', operador).send({ anio: 2099 })).status).toBe(403);
    expect((await api('post', '/festivos/sincronizacion', cliente).send({ anio: 2099 })).status).toBe(403);
    expect((await request(app).post('/api/v1/festivos/sincronizacion').send({ anio: 2099 })).status).toBe(401);
    for (const cuerpo of [{ anio: 1999 }, { anio: 2101 }, { anio: 'dos mil' }, {}, { anio: 2099, extra: 1 }]) {
      const res = await api('post', '/festivos/sincronizacion').send(cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('VALIDACION');
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  test('HU-67 asegurarAnio sincroniza solo si el año no tiene festivos de Nager.Date', async () => {
    const fetch = responde([festivo('2097-01-01', 'Año Nuevo')]);
    expect(await festivos.asegurarAnio(2097)).toMatchObject({ anio: 2097, agregados: 1 });
    expect(await festivos.asegurarAnio(2097)).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(festivos.aniosPorAsegurar(new Date('2026-11-28T12:00:00-05:00'))).toEqual([2026]);
    expect(festivos.aniosPorAsegurar(new Date('2026-12-01T00:30:00-05:00'))).toEqual([2026, 2027]);
  });
});

// ====================================================================== HU-68
describe('HU-68 Pico y placa en festivos', () => {
  const LUNES_FESTIVO = '2027-01-11T08:00:00-05:00';
  const LUNES_HABIL = '2027-01-18T08:00:00-05:00';
  let sede;
  let idReyes;
  beforeAll(async () => {
    sede = await crearSede(admin, { carros: 3, motos: 1 });
    [[{ id_festivo: idReyes }]] = await pool.query("SELECT id_festivo FROM festivo WHERE fecha = '2027-01-11'");
  });

  const placa6 = () => `${placaAleatoria().slice(0, 5)}6`;
  const entrar = (placa) => api('post', '/movimientos', operador).send({ placa, tipo: 'carro', idPuerta: sede.puertas.mixta });
  /** Deja la celda libre para la siguiente prueba (anulación dentro de los 15 minutos). */
  const anular = (idMovimiento) => api('patch', `/movimientos/${idMovimiento}/anulacion`, operador).send({ motivo: 'Prueba de festivos' });

  test('HU-68 E1 en un festivo activo entra el vehículo con el dígito restringido dentro de la franja', async () => {
    fijarReloj(LUNES_FESTIVO);
    const res = await entrar(placa6());
    expect(res.status).toBe(201);
    expect((await anular(res.body.data.idMovimiento)).status).toBe(200);
  });

  test('HU-68 E2 el pico y placa de hoy en un festivo dice «Festivo: sin pico y placa» con su nombre', async () => {
    fijarReloj(LUNES_FESTIVO);
    for (const token of [admin, operador, cliente]) {
      const res = await api('get', '/restricciones-placa/hoy', token);
      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        fecha: '2027-01-11',
        diaSemana: 1,
        tipos: { carro: null, moto: null },
        festivo: { fecha: '2027-01-11', nombre: 'Día de los Reyes Magos' },
        mensaje: 'Festivo: sin pico y placa (Día de los Reyes Magos)',
      });
    }
    fijarReloj(LUNES_HABIL);
    const habil = await api('get', '/restricciones-placa/hoy', operador);
    expect(habil.body.data).toMatchObject({ festivo: null, mensaje: null });
    expect(habil.body.data.tipos.carro).toMatchObject({ digitos: [6, 9] });
  });

  test('HU-68 E3 en un día hábil o con el festivo desactivado se rechaza como en la spec 006', async () => {
    fijarReloj(LUNES_HABIL);
    const habil = await entrar(placa6());
    expect(habil.status).toBe(409);
    expect(habil.body.error.code).toBe('PICO_Y_PLACA');

    expect((await api('patch', `/festivos/${idReyes}/estado`).send({ estado: 'inactivo' })).status).toBe(200);
    try {
      fijarReloj(LUNES_FESTIVO);
      const desactivado = await entrar(placa6());
      expect(desactivado.status).toBe(409);
      expect(desactivado.body.error.code).toBe('PICO_Y_PLACA');
      expect((await api('get', '/restricciones-placa/hoy')).body.data).toMatchObject({ festivo: null });
    } finally {
      expect((await api('patch', `/festivos/${idReyes}/estado`).send({ estado: 'activo' })).status).toBe(200);
    }
    const otraVez = await entrar(placa6());
    expect(otraVez.status).toBe(201);
    expect((await anular(otraVez.body.data.idMovimiento)).status).toBe(200);
  });

  test('HU-68 el reporte de restringidos de un festivo queda vacío y lo indica', async () => {
    const res = await api('get', '/reportes/restringidos?fecha=2027-01-11');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ titulo: 'Vehículos restringidos el lunes 2027-01-11 (festivo: Día de los Reyes Magos)', filas: [] });
    expect(res.body.data.resumen).toMatchObject({ total: 0, festivo: 'Día de los Reyes Magos' });
    const habil = await api('get', '/reportes/restringidos?fecha=2027-01-18');
    expect(habil.body.data.resumen.festivo).toBeNull();
  });
});

// ====================================================================== HU-69
describe('HU-69 Administrar los festivos', () => {
  test('HU-69 E1 lista los del año por fecha con nombre, origen, estado y día de la semana', async () => {
    const res = await api('get', '/festivos?anio=2027&limit=50', operador);
    expect(res.status).toBe(200);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 50, total: 19, anio: 2027 });
    expect(res.body.data[0]).toEqual({ idFestivo: expect.any(Number), fecha: '2027-01-01', nombre: 'Año Nuevo', fuente: 'nager', estado: 'activo', diaSemana: 'viernes' });
    const fechas = res.body.data.map((f) => f.fecha);
    expect(fechas).toEqual([...fechas].sort());
    // Sin año, el actual del reloj del servidor.
    fijarReloj('2026-11-28T12:00:00-05:00');
    const actual = await api('get', '/festivos?limit=5', cliente);
    expect(actual.status).toBe(200);
    expect(actual.body.meta).toMatchObject({ anio: 2026, total: 19, limit: 5 });
    expect(actual.body.data).toHaveLength(5);
    expect((await request(app).get('/api/v1/festivos')).status).toBe(401);
    expect((await api('get', '/festivos?anio=1990')).status).toBe(422);
  });

  test('HU-69 E2 un día manual queda activo; una fecha repetida da 409', async () => {
    const res = await api('post', '/festivos').send({ fecha: '2098-05-04', nombre: '  Aniversario de la sede  ' });
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({ idFestivo: expect.any(Number), fecha: '2098-05-04', nombre: 'Aniversario de la sede', fuente: 'manual', estado: 'activo', diaSemana: 'domingo' });
    const repetido = await api('post', '/festivos').send({ fecha: '2098-05-04', nombre: 'Otro nombre' });
    expect(repetido.status).toBe(409);
    expect(repetido.body.error).toMatchObject({ code: 'FESTIVO_DUPLICADO', message: 'Ya hay un festivo el 04/05/2098.' });
    const [[bitacora]] = await pool.query("SELECT COUNT(*) AS n FROM bitacora WHERE entidad = 'festivo' AND accion = 'crear' AND id_registro = ?", [res.body.data.idFestivo]);
    expect(bitacora.n).toBe(1);
    expect((await api('post', '/festivos', operador).send({ fecha: '2098-05-05', nombre: 'Día del operador' })).status).toBe(403);
    for (const cuerpo of [{ fecha: '2098-02-30', nombre: 'Fecha imposible' }, { fecha: '04/05/2098', nombre: 'Formato' }, { fecha: '2098-05-06', nombre: 'ab' }, { fecha: '2098-05-06' }, { fecha: '2098-05-06', nombre: 'Día', fuente: 'nager' }]) {
      expect((await api('post', '/festivos').send(cuerpo)).status).toBe(422);
    }
  });

  test('HU-69 E3 desactivar hace que vuelva el pico y placa ese día; activarlo lo quita', async () => {
    const creado = (await api('post', '/festivos').send({ fecha: '2098-06-02', nombre: 'Día de prueba' })).body.data;
    const desactivado = await api('patch', `/festivos/${creado.idFestivo}/estado`).send({ estado: 'inactivo' });
    expect(desactivado.status).toBe(200);
    expect(desactivado.body.data.estado).toBe('inactivo');
    expect(await festivos.activoEn('2098-06-02')).toBeNull();
    // Repetir el mismo estado no falla ni deja otra entrada en la bitácora.
    expect((await api('patch', `/festivos/${creado.idFestivo}/estado`).send({ estado: 'inactivo' })).status).toBe(200);
    const activado = await api('patch', `/festivos/${creado.idFestivo}/estado`).send({ estado: 'activo' });
    expect(activado.body.data.estado).toBe('activo');
    expect(await festivos.activoEn('2098-06-02')).toMatchObject({ nombre: 'Día de prueba' });
    const [[bitacora]] = await pool.query("SELECT COUNT(*) AS n FROM bitacora WHERE entidad = 'festivo' AND accion = 'cambiar_estado' AND id_registro = ?", [creado.idFestivo]);
    expect(bitacora.n).toBe(2);
    expect((await api('patch', '/festivos/999999/estado').send({ estado: 'activo' })).status).toBe(404);
    expect((await api('patch', `/festivos/${creado.idFestivo}/estado`).send({ estado: 'borrado' })).status).toBe(422);
    expect((await api('patch', `/festivos/${creado.idFestivo}/estado`, operador).send({ estado: 'inactivo' })).status).toBe(403);
  });
});
