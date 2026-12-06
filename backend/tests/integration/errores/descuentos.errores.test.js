// Escenarios de error E01–E10 · spec 011 Descuentos (HU-49…HU-51).
const { registrar } = require('../../setup/errores');

const valido = { nombre: 'Descuento de prueba', tipo: 'porcentaje', valor: 10, vigenteDesde: '2027-01-01', vigenteHasta: '2027-01-31' };

const casos = {
  E01: { metodo: 'post', ruta: '/descuentos', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true, campo: 'nombre' },
  E02: { metodo: 'post', ruta: '/descuentos', cuerpo: { nombre: 'ab', tipo: 'otro', valor: 'x', vigenteDesde: 'x', vigenteHasta: 'y' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'put', ruta: '/descuentos/abc', cuerpo: valido, quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/descuentos', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/descuentos', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/descuentos', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/descuentos', cuerpo: valido, quien: 'operador', esperado: [403] },
  E07: { na: 'Los descuentos son un catálogo de la sede sin propietario; el Cliente no tiene permisos sobre el módulo (su 403 se prueba en E06 con el mismo mecanismo y en descuentos.test.js HU-49 E3).' },
  E08: { metodo: 'put', ruta: '/descuentos/999999', cuerpo: valido, quien: 'admin', esperado: [404] },
  E09: { metodo: 'post', ruta: '/descuentos', cuerpo: { ...valido, nombre: 'Motos fin de semana' }, quien: 'admin', esperado: [409], code: 'DESCUENTO_DUPLICADO' },
  E10: {
    metodo: 'post',
    ruta: '/descuentos',
    cuerpo: { ...valido, nombre: 'Porcentaje imposible', valor: 120 },
    quien: 'admin',
    esperado: [422],
    detalles: true,
    campo: 'valor',
    nota: 'RF-DES-01: un porcentaje va de 1 a 100',
  },
};

registrar('011 descuentos', casos);
module.exports = { modulo: '011-descuentos', casos };
