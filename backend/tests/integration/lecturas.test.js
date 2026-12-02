// Pruebas de integración de las lecturas de placa (spec 014: HU-59). El servicio de reconocimiento se autentica con la
// clave de integración (en pruebas, la de desarrollo por defecto); el reloj queda fijo el domingo 29/11/2026.
const { pool } = require('../../src/config/database');
const env = require('../../src/config/env');
const { app, request, tokenDe, auth } = require('../setup/helpers');
const { placaAleatoria } = require('../setup/infraestructura');
const { crearSede, fijarReloj, DOMINGO_10AM } = require('../setup/sede');

let admin;
let operador;
let cliente;
let sede;
beforeAll(async () => {
  [admin, operador, cliente] = await Promise.all([tokenDe('admin'), tokenDe('operador'), tokenDe('cliente')]);
  sede = await crearSede(admin, { carros: 4, motos: 1 });
});
beforeEach(() => fijarReloj(DOMINGO_10AM));
afterEach(() => jest.restoreAllMocks());

const api = (metodo, ruta, token = operador) => request(app)[metodo](`/api/v1${ruta}`).set(auth(token));
const enviarLectura = (cuerpo, clave = env.CLAVE_INTEGRACION_PLACAS) => {
  const peticion = request(app).post('/api/v1/lecturas-placa');
  return (clave ? peticion.set('X-Clave-Integracion', clave) : peticion).send(cuerpo);
};
const estadoLectura = async (id) => (await pool.query('SELECT estado, id_movimiento FROM lectura_placa WHERE id_lectura = ?', [id]))[0][0];

describe('HU-59 Recibir la placa leída por reconocimiento automático', () => {
  test('HU-59 E1 la lectura al 95 % queda pendiente en su puerta y la entrada y la salida con ella la confirman', async () => {
    const placa = placaAleatoria();
    const res = await enviarLectura({ placa: placa.toLowerCase(), confianza: 95, idPuerta: sede.puertas.mixta, imagenUrl: 'https://camaras.parqueaderoabc.co/1.jpg' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ placa, confianza: 95, dudosa: false, estado: 'pendiente', puerta: { idPuerta: sede.puertas.mixta } });
    const pendientes = await api('get', `/lecturas-placa?puerta=${sede.puertas.mixta}&estado=pendiente`);
    expect(pendientes.body.data[0].idLectura).toBe(res.body.data.idLectura);

    const entrada = await api('post', '/movimientos').send({ placa, tipo: 'carro', idPuerta: sede.puertas.mixta, idLectura: res.body.data.idLectura });
    expect(entrada.status).toBe(201);
    expect(await estadoLectura(res.body.data.idLectura)).toEqual({ estado: 'confirmada', id_movimiento: entrada.body.data.idMovimiento });

    const deSalida = await enviarLectura({ placa, confianza: 99, idPuerta: sede.puertas.mixta });
    const salida = await api('post', `/movimientos/${entrada.body.data.idMovimiento}/salida`).send({ idPuerta: sede.puertas.mixta, idLectura: deSalida.body.data.idLectura });
    expect(salida.status).toBe(200);
    expect((await estadoLectura(deSalida.body.data.idLectura)).estado).toBe('confirmada');
    // Una lectura ya usada no se vuelve a usar.
    const otra = await api('post', '/movimientos').send({ placa, idPuerta: sede.puertas.mixta, idLectura: res.body.data.idLectura });
    expect(otra.status).toBe(409);
    expect(otra.body.error.code).toBe('LECTURA_NO_PENDIENTE');
  });

  test('HU-59 E2 la lectura al 70 % es dudosa: alerta y exige que el operador la confirme o la corrija', async () => {
    const placa = placaAleatoria();
    const res = await enviarLectura({ placa, confianza: 70, idPuerta: sede.puertas.mixta });
    expect(res.body.data.dudosa).toBe(true);
    const [[alerta]] = await pool.query("SELECT mensaje FROM alerta WHERE tipo = 'lectura_dudosa' AND referencia = ?", [`lectura:${res.body.data.idLectura}`]);
    expect(alerta.mensaje).toBe(`Lectura dudosa de ${placa} (70 %) en Principal`);

    const sinConfirmar = await api('post', '/movimientos').send({ placa, tipo: 'carro', idPuerta: sede.puertas.mixta, idLectura: res.body.data.idLectura });
    expect(sinConfirmar.status).toBe(409);
    expect(sinConfirmar.body.error.code).toBe('LECTURA_POR_CONFIRMAR');
    const confirmada = await api('post', '/movimientos').send({ placa, tipo: 'carro', idPuerta: sede.puertas.mixta, idLectura: res.body.data.idLectura, confirmarLectura: true });
    expect(confirmada.status).toBe(201);
    await api('post', `/movimientos/${confirmada.body.data.idMovimiento}/salida`).send({ idPuerta: sede.puertas.mixta }).expect(200);

    // Con la placa corregida por el operador no hace falta confirmar.
    const dudosa = await enviarLectura({ placa: 'ABC12', confianza: 60, idPuerta: sede.puertas.mixta });
    const corregida = await api('post', '/movimientos').send({ placa: placaAleatoria(), tipo: 'carro', idPuerta: sede.puertas.mixta, idLectura: dudosa.body.data.idLectura });
    expect(corregida.status).toBe(201);
    await api('post', `/movimientos/${corregida.body.data.idMovimiento}/salida`).send({ idPuerta: sede.puertas.mixta }).expect(200);
  });

  test('HU-59 E3 sin la clave de integración válida → 401 (tampoco sirve una sesión)', async () => {
    const cuerpo = { placa: 'ABC123', confianza: 95, idPuerta: sede.puertas.mixta };
    const sin = await enviarLectura(cuerpo, null);
    expect(sin.status).toBe(401);
    expect(sin.body.error.code).toBe('CLAVE_INTEGRACION_INVALIDA');
    expect((await enviarLectura(cuerpo, 'otra-clave')).status).toBe(401);
    expect((await request(app).post('/api/v1/lecturas-placa').set(auth(admin)).send(cuerpo)).status).toBe(401);
  });

  test('otra puerta → 422; confianza fuera de rango → 422; descartar; el Cliente no consulta', async () => {
    const res = await enviarLectura({ placa: placaAleatoria(), confianza: 90, idPuerta: sede.puertas.entrada });
    const otraPuerta = await api('post', '/movimientos').send({ placa: res.body.data.placa, tipo: 'carro', idPuerta: sede.puertas.mixta, idLectura: res.body.data.idLectura });
    expect(otraPuerta.status).toBe(422);
    expect(otraPuerta.body.error.details[0]).toEqual({ campo: 'idLectura', mensaje: 'La lectura es de otra puerta.' });
    expect((await enviarLectura({ placa: 'ABC123', confianza: 120, idPuerta: sede.puertas.mixta })).status).toBe(422);
    expect((await enviarLectura({ placa: 'ABC123', confianza: 90, idPuerta: 99999999 })).status).toBe(422);
    const descarte = await api('patch', `/lecturas-placa/${res.body.data.idLectura}/descarte`);
    expect(descarte.body.data.estado).toBe('descartada');
    expect((await api('patch', `/lecturas-placa/${res.body.data.idLectura}/descarte`)).status).toBe(409);
    expect((await api('patch', '/lecturas-placa/99999999/descarte')).status).toBe(404);
    expect((await api('get', '/lecturas-placa', cliente)).status).toBe(403);
  });
});
