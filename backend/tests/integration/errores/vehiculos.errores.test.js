// Escenarios de error E01–E10 · spec 005 Vehículos (HU-25…HU-28).
const { registrar } = require('../../setup/errores');

const valido = { placa: 'ABC123', tipo: 'carro', color: 'Rojo', marca: 'Chevrolet', modelo: 2018 };

const casos = {
  E01: { metodo: 'post', ruta: '/vehiculos', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true, campo: 'placa' },
  E02: { metodo: 'post', ruta: '/vehiculos', cuerpo: { placa: '12', tipo: 'bicicleta', color: '', marca: '', modelo: 'x' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'get', ruta: '/vehiculos/abc', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/vehiculos', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/vehiculos', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/vehiculos', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/vehiculos', cuerpo: valido, quien: 'cliente', esperado: [403] },
  E07: { metodo: 'get', ruta: '/vehiculos/3', quien: 'cliente', esperado: [403, 404], nota: 'RNF-PRI-02: vehículo de otro cliente' },
  E08: { metodo: 'get', ruta: '/vehiculos/999999', quien: 'admin', esperado: [404] },
  E09: { metodo: 'post', ruta: '/vehiculos', cuerpo: valido, quien: 'admin', esperado: [409], code: 'PLACA_DUPLICADA' },
  E10: {
    metodo: 'post',
    ruta: '/vehiculos',
    cuerpo: { ...valido, placa: 'ZZZ999', tipo: 'moto' },
    quien: 'admin',
    esperado: [422],
    detalles: true,
    campo: 'placa',
    nota: 'RN-11: formato de placa de moto',
  },
};

registrar('005 vehiculos', casos);
module.exports = { modulo: '005-vehiculos', casos };
