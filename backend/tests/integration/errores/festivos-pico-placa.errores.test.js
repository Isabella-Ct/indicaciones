// Escenarios de error E01–E10 · spec 016 Festivos de pico y placa (HU-67…HU-69).
const { registrar } = require('../../setup/errores');

const casos = {
  E01: { metodo: 'post', ruta: '/festivos', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/festivos', cuerpo: { fecha: '31-12-2026', nombre: '' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'patch', ruta: '/festivos/abc/estado', cuerpo: { estado: 'inactivo' }, quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/festivos', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/festivos', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/festivos', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/festivos', cuerpo: { fecha: '2027-05-05', nombre: 'Día no autorizado' }, quien: 'operador', esperado: [403] },
  E07: { na: 'Los festivos son un calendario global sin propietario; el Cliente no tiene permisos de pico y placa más allá de consultar (el 403 del Cliente es el mismo mecanismo de E06).' },
  E08: { metodo: 'patch', ruta: '/festivos/999999/estado', cuerpo: { estado: 'inactivo' }, quien: 'admin', esperado: [404] },
  E09: { metodo: 'post', ruta: '/festivos', cuerpo: { fecha: '2026-01-01', nombre: 'Año Nuevo repetido' }, quien: 'admin', esperado: [409], nota: 'la fecha ya existe' },
  E10: { metodo: 'post', ruta: '/festivos/sincronizacion', cuerpo: { anio: 1999 }, quien: 'admin', esperado: [422], detalles: true, nota: 'el año va de 2000 a 2100' },
};

registrar('016 festivos-pico-placa', casos);
module.exports = { modulo: '016-festivos-pico-placa', casos };
