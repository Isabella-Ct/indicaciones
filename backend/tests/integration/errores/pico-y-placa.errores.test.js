// Escenarios de error E01–E10 · spec 006 Pico y placa (HU-29…HU-30).
const { registrar } = require('../../setup/errores');

const valida = { diaSemana: 1, tipoVehiculo: 'carro', digitos: [1, 2], posicionDigito: 'ultimo', horaInicio: '05:00', horaFin: '20:00', vigenteDesde: '2026-01-01' };

const casos = {
  E01: { metodo: 'post', ruta: '/restricciones-placa', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/restricciones-placa', cuerpo: { ...valida, diaSemana: 9, digitos: [12], horaInicio: '25:00' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'put', ruta: '/restricciones-placa/abc', cuerpo: valida, quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/restricciones-placa', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/restricciones-placa', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/restricciones-placa', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/restricciones-placa', cuerpo: valida, quien: 'operador', esperado: [403] },
  E07: {
    na: 'Las restricciones de pico y placa son configuración global sin propietario; el Cliente solo las consulta (permiso restricciones.ver) y no puede apuntar a datos de otra persona.',
  },
  E08: { metodo: 'delete', ruta: '/restricciones-placa/999999', quien: 'admin', esperado: [404] },
  E09: { metodo: 'post', ruta: '/restricciones-placa', cuerpo: valida, quien: 'admin', esperado: [409], nota: 'RN-14: vigencias cruzadas el mismo día y tipo' },
  E10: {
    metodo: 'post',
    ruta: '/restricciones-placa',
    cuerpo: { ...valida, diaSemana: 3, horaInicio: '20:00', horaFin: '05:00' },
    quien: 'admin',
    esperado: [422],
    detalles: true,
    campo: 'horaFin',
    nota: 'la hora de fin debe ser posterior a la de inicio',
  },
};

registrar('006 pico-y-placa', casos);
module.exports = { modulo: '006-pico-y-placa', casos };
