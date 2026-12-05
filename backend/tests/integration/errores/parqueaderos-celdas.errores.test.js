// Escenarios de error E01–E10 · spec 004 Parqueaderos y celdas (HU-17…HU-24).
const { registrar } = require('../../setup/errores');

const casos = {
  E01: [
    { metodo: 'post', ruta: '/parqueaderos', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true, campo: 'nombre' },
    { metodo: 'post', ruta: '/celdas', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true, campo: 'codigo' },
  ],
  E02: { metodo: 'post', ruta: '/parqueaderos', cuerpo: { nombre: 'x', direccion: '', pisos: 0 }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'get', ruta: '/parqueaderos/abc', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/parqueaderos', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/celdas', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/celdas', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/parqueaderos', cuerpo: { nombre: 'Sede no autorizada', direccion: 'Calle 1', pisos: 1 }, quien: 'operador', esperado: [403] },
  E07: {
    na: 'Parqueaderos y celdas son infraestructura de la sede, sin propietario: ningún registro pertenece a un Cliente (su 403 se prueba en E06 y en celdas.test.js HU-22).',
  },
  E08: [
    { metodo: 'get', ruta: '/parqueaderos/999999', quien: 'admin', esperado: [404] },
    { metodo: 'get', ruta: '/celdas/999999', quien: 'admin', esperado: [404] },
  ],
  E09: { metodo: 'post', ruta: '/parqueaderos', cuerpo: { nombre: 'Parqueadero ABC', direccion: 'Calle 1 # 2-3', pisos: 1 }, quien: 'admin', esperado: [409], nota: 'nombre repetido' },
  E10: {
    metodo: 'post',
    ruta: '/celdas',
    cuerpo: { idParqueadero: 2, codigo: 'Z-99', tipoVehiculo: 'carro', piso: 1 },
    quien: 'admin',
    esperado: [409, 422],
    nota: 'RN-10: parqueadero inactivo',
  },
};

registrar('004 parqueaderos-celdas', casos);
module.exports = { modulo: '004-parqueaderos-celdas', casos };
