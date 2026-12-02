// Escenarios de error E01–E10 · spec 015 Reportes e indicadores (HU-63…HU-66). Son consultas de solo lectura.
const { registrar } = require('../../setup/errores');

const casos = {
  E01: { metodo: 'get', ruta: '/reportes/entradas', quien: 'admin', esperado: [422], detalles: true, campo: 'desde' },
  E02: { metodo: 'get', ruta: '/reportes/entradas?desde=2026-13-45&hasta=abc', quien: 'admin', esperado: [422], detalles: true },
  E03: { na: 'Los reportes e indicadores solo reciben parámetros de consulta (desde, hasta, formato…): no existen rutas con identificador.' },
  E04: { metodo: 'get', ruta: '/reportes/usuarios', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/indicadores', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/indicadores', quien: 'token-revocado:supervisor', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'get', ruta: '/reportes/usuarios', quien: 'operador', esperado: [403] },
  E07: { na: 'Los reportes son agregados de la sede sin dueño: el Cliente no tiene reportes.ver ni indicadores.ver (su 403 se prueba en E06 y en reportes.test.js HU-63 E5).' },
  E08: { metodo: 'get', ruta: '/reportes/no-existe', quien: 'admin', esperado: [404], code: 'RUTA_NO_ENCONTRADA', nota: 'reporte inexistente' },
  E09: { na: 'Los reportes son consultas de solo lectura: no crean ni cambian estado, así que no hay duplicados ni conflictos de estado posibles.' },
  E10: { metodo: 'get', ruta: '/reportes/entradas?desde=2026-12-31&hasta=2026-12-01', quien: 'admin', esperado: [422], detalles: true, nota: 'RN-30: el rango no puede estar invertido' },
};

registrar('015 reportes-indicadores', casos);
module.exports = { modulo: '015-reportes-indicadores', casos };
