// Escenarios de error E01–E10 · spec 007 Control de ingreso y salida (HU-31…HU-35): movimientos y tickets.
const { registrar } = require('../../setup/errores');
const { app, request, tokenDe, auth } = require('../../setup/helpers');
const { crearSede, fijarReloj, DOMINGO_10AM } = require('../../setup/sede');
const { placaAleatoria } = require('../../setup/infraestructura');

// Sede propia (parqueadero, puertas y celdas) creada una sola vez, para no tocar las celdas de la semilla.
let sedePromesa;
const sede = () => {
  sedePromesa ??= tokenDe('admin').then((t) => crearSede(t));
  return sedePromesa;
};

beforeEach(() => {
  fijarReloj(DOMINGO_10AM); // domingo: sin pico y placa
});
afterEach(() => jest.restoreAllMocks());

const casos = {
  E01: { metodo: 'post', ruta: '/movimientos', cuerpo: {}, quien: 'operador', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/movimientos', cuerpo: { placa: '1', idPuerta: 'x', tipo: 'avion' }, quien: 'operador', esperado: [422], detalles: true },
  E03: { metodo: 'post', ruta: '/movimientos/abc/salida', cuerpo: { idPuerta: 1 }, quien: 'operador', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/movimientos', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/movimientos', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/movimientos', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/movimientos', cuerpo: { placa: 'ABC123', tipo: 'carro', idPuerta: 1 }, quien: 'cliente', esperado: [403] },
  E07: { metodo: 'get', ruta: '/tickets/T-000001', quien: 'cliente', esperado: [403, 404], nota: 'el Cliente no consulta tickets ajenos' },
  E08: [
    { metodo: 'get', ruta: '/tickets/T-999999', quien: 'operador', esperado: [404] },
    { metodo: 'post', ruta: '/movimientos/999999/salida', cuerpo: { idPuerta: 1 }, quien: 'operador', esperado: [404] },
  ],
  E09: {
    metodo: 'post',
    ruta: '/movimientos',
    quien: 'operador',
    esperado: [409],
    nota: 'RN-15: la placa ya tiene un movimiento abierto',
    cuerpo: async () => {
      const s = await sede();
      const placa = placaAleatoria();
      const token = await tokenDe('operador');
      const cuerpo = { placa, tipo: 'carro', idPuerta: s.puertas.mixta };
      const primera = await request(app).post('/api/v1/movimientos').set(auth(token)).send(cuerpo);
      if (primera.status !== 201) throw new Error(`Preparación: ${JSON.stringify(primera.body)}`);
      return cuerpo;
    },
  },
  E10: {
    metodo: 'post',
    ruta: '/movimientos',
    quien: 'operador',
    esperado: [409, 422],
    nota: 'la entrada no puede registrarse por una puerta solo de salida',
    cuerpo: async () => ({ placa: placaAleatoria(), tipo: 'carro', idPuerta: (await sede()).puertas.salida }),
  },
};

registrar('007 control-ingreso-salida', casos);
module.exports = { modulo: '007-control-ingreso-salida', casos };
