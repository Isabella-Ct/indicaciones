// Escenarios de error E01–E10 · spec 008 Tarifas (HU-36…HU-39).
const { registrar } = require('../../setup/errores');

const valida = {
  nombre: 'Tarifa de prueba',
  tipoVehiculo: 'carro',
  tipoCliente: 'ocasional',
  valorPrimeraHora: 5000,
  minutosFraccion: 15,
  valorFraccion: 1000,
  vigenteDesde: '2026-01-01',
};

const casos = {
  E01: { metodo: 'post', ruta: '/tarifas', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true, campo: 'nombre' },
  E02: {
    metodo: 'post',
    ruta: '/tarifas',
    cuerpo: { ...valida, tipoVehiculo: 'bus', valorPrimeraHora: -5, minutosFraccion: 0, valorFraccion: 'a', vigenteDesde: 'ayer' },
    quien: 'admin',
    esperado: [422],
    detalles: true,
  },
  E03: { metodo: 'put', ruta: '/tarifas/abc', cuerpo: valida, quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/tarifas', quien: 'sin-token', esperado: [401], nota: 'sin ?vigentes=true la consulta no es pública' },
  E05: [
    { metodo: 'get', ruta: '/tarifas', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/tarifas', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/tarifas', cuerpo: valida, quien: 'operador', esperado: [403] },
  E07: { na: 'Las tarifas son un catálogo sin propietario: el Cliente solo ve las vigentes por la consulta pública y no existen tarifas de otra persona.' },
  E08: { metodo: 'put', ruta: '/tarifas/999999', cuerpo: valida, quien: 'admin', esperado: [404] },
  E09: { metodo: 'post', ruta: '/tarifas', cuerpo: valida, quien: 'admin', esperado: [409], code: 'TARIFA_SUPERPUESTA', nota: 'RN-18: se cruza con la vigente' },
  E10: { metodo: 'post', ruta: '/tarifas', cuerpo: { ...valida, topeDiario: 100 }, quien: 'admin', esperado: [422], detalles: true, campo: 'topeDiario', nota: 'RF-TAR-02: el tope diario no puede ser menor que la primera hora' },
};

registrar('008 tarifas', casos);
module.exports = { modulo: '008-tarifas', casos };
