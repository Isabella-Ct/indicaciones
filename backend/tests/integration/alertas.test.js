// Pruebas de integración de las alertas para el Administrador (spec 014: HU-60). El reloj queda fijo; cada prueba usa
// una sede propia para que la ocupación no dependa de otras suites.
const { pool } = require('../../src/config/database');
const alertas = require('../../src/modules/alertas/alertas.service');
const { app, request, tokenDe, auth } = require('../setup/helpers');
const { placaAleatoria, crearVehiculo, abrirMovimiento } = require('../setup/infraestructura');
const { crearSede, fijarReloj, DOMINGO_10AM, LUNES_8AM } = require('../setup/sede');

let admin;
let operador;
beforeAll(async () => {
  [admin, operador] = await Promise.all([tokenDe('admin'), tokenDe('operador')]);
});
afterEach(() => jest.restoreAllMocks());

const api = (metodo, ruta, token = admin) => request(app)[metodo](`/api/v1${ruta}`).set(auth(token));
const alertaDe = async (tipo, referencia) => {
  const [[fila]] = await pool.query('SELECT id_alerta, mensaje, leida FROM alerta WHERE tipo = ? AND referencia = ? ORDER BY id_alerta DESC LIMIT 1', [tipo, referencia]);
  return fila ?? null;
};

describe('HU-60 Generar alertas para el administrador', () => {
  test('HU-60 E1 rechazo por pico y placa, incidencia, ocupación > 90 % y 24 horas dentro crean alertas', async () => {
    const sede = await crearSede(admin, { carros: 1, motos: 1 });
    // Lunes a las 08:00: los carros terminados en 6 tienen pico y placa en la semilla.
    fijarReloj(LUNES_8AM);
    const restringida = `${placaAleatoria().slice(0, 5)}6`;
    const rechazo = await api('post', '/movimientos', operador).send({ placa: restringida, tipo: 'carro', idPuerta: sede.puertas.mixta });
    expect(rechazo.status).toBe(409);
    expect((await alertaDe('pico_y_placa', `rechazo:${restringida}`)).mensaje).toContain(restringida);

    fijarReloj(DOMINGO_10AM);
    const incidencia = await api('post', '/incidencias', operador).send({ tipo: 'rayon', placa: restringida, tipoVehiculo: 'carro', fechaHoraEvento: '2026-11-29T09:00', descripcion: 'Rayón en el capó al parquear' });
    expect(await alertaDe('incidencia', `incidencia:${incidencia.body.data.idIncidencia}`)).not.toBeNull();

    // La sede tiene una sola celda de carro: con un carro dentro la ocupación es del 100 %.
    const entrada = await api('post', '/movimientos', operador).send({ placa: placaAleatoria(), tipo: 'carro', idPuerta: sede.puertas.mixta });
    expect(entrada.status).toBe(201);
    const ocupacion = await alertaDe('ocupacion_alta', `ocupacion:${sede.idParqueadero}:carro`);
    expect(ocupacion.mensaje).toContain('100 %');
    // Mientras siga sin leer no se repite.
    expect(await alertas.revisarOcupacion({ idParqueadero: sede.idParqueadero, tipo: 'carro' })).toBe(false);
    await api('post', `/movimientos/${entrada.body.data.idMovimiento}/salida`, operador).send({ idPuerta: sede.puertas.mixta }).expect(200);

    // Un vehículo que entró hace 25 horas: una sola alerta de permanencia.
    const v = await crearVehiculo();
    const idMovimiento = await abrirMovimiento(v.id, sede.celdas.carro[0], { entrada: new Date('2026-11-28T09:00:00-05:00') });
    await alertas.controlarPermanencias(new Date(DOMINGO_10AM));
    await alertas.controlarPermanencias(new Date(DOMINGO_10AM));
    const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM alerta WHERE tipo = 'permanencia_larga' AND referencia = ?", [`permanencia:${idMovimiento}`]);
    expect(n).toBe(1);
    await pool.query("UPDATE movimiento SET estado = 'anulado', motivo_anulacion = 'Prueba de permanencia', fecha_anulacion = NOW(), id_usuario_anulacion = 1 WHERE id_movimiento = ?", [idMovimiento]);
    await pool.query("UPDATE celda SET estado = 'disponible', id_vehiculo_actual = NULL WHERE id_celda = ?", [sede.celdas.carro[0]]);
  });

  test('HU-60 E2 la bandeja muestra la más reciente primero con las no leídas y se marcan como leídas', async () => {
    fijarReloj(DOMINGO_10AM);
    const res = await api('get', '/alertas?leida=false&limit=100');
    expect(res.status).toBe(200);
    const fechas = res.body.data.map((a) => a.fecha);
    expect(fechas).toEqual([...fechas].sort().reverse());
    expect(res.body.meta.noLeidas).toBeGreaterThan(0);
    const [primera] = res.body.data;
    const leida = await api('patch', `/alertas/${primera.idAlerta}/lectura`);
    expect(leida.status).toBe(200);
    expect(leida.body.data.leida).toBe(true);
    const despues = await api('get', '/alertas?leida=false&limit=100');
    expect(despues.body.meta.noLeidas).toBe(res.body.meta.noLeidas - 1);
    expect(despues.body.data.map((a) => a.idAlerta)).not.toContain(primera.idAlerta);
    expect((await api('patch', '/alertas/99999999/lectura')).status).toBe(404);
    expect((await api('get', '/alertas', operador)).status).toBe(403);
  });

  test('HU-60 E3 la alerta de una incidencia enlaza a su detalle', async () => {
    fijarReloj(DOMINGO_10AM);
    const i = await api('post', '/incidencias', operador).send({ tipo: 'choque', placa: placaAleatoria(), tipoVehiculo: 'carro', fechaHoraEvento: '2026-11-29T09:30', descripcion: 'Choque contra la columna del sótano' });
    const res = await api('get', '/alertas?tipo=incidencia&limit=100');
    const alerta = res.body.data.find((a) => a.referencia === `incidencia:${i.body.data.idIncidencia}`);
    expect(alerta.enlace).toBe(`/incidencia.html?id=${i.body.data.idIncidencia}`);
  });
});
