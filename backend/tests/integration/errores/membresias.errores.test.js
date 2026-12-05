// Escenarios de error E01–E10 · spec 010 Membresías (HU-46…HU-48): planes y membresías.
const { registrar } = require('../../setup/errores');

const casos = {
  E01: [
    { metodo: 'post', ruta: '/membresias', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true },
    { metodo: 'post', ruta: '/planes-membresia', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true, campo: 'nombre' },
  ],
  E02: { metodo: 'post', ruta: '/membresias', cuerpo: { idVehiculo: 'x', idPlan: 'y', pago: 'z' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'patch', ruta: '/membresias/abc/cancelacion', cuerpo: { motivo: 'Motivo suficientemente largo' }, quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/membresias', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/membresias', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/membresias', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/planes-membresia', cuerpo: { nombre: 'Plan no autorizado', tipoVehiculo: 'carro', valorMensual: 100000, diasVigencia: 30 }, quien: 'operador', esperado: [403] },
  E07: {
    metodo: 'post',
    ruta: '/membresias',
    cuerpo: { idVehiculo: 3, idPlan: 1, pago: { metodo: 'efectivo', valorRecibido: 200000 } },
    quien: 'cliente',
    esperado: [403],
    nota: 'RNF-PRI-02: el Cliente no suscribe el vehículo de otro',
  },
  E08: { metodo: 'patch', ruta: '/membresias/999999/cancelacion', cuerpo: { motivo: 'Motivo suficientemente largo' }, quien: 'admin', esperado: [404] },
  E09: {
    metodo: 'post',
    ruta: '/planes-membresia',
    cuerpo: { nombre: 'Mensual carro', tipoVehiculo: 'carro', valorMensual: 180000, diasVigencia: 30 },
    quien: 'admin',
    esperado: [409],
    nota: 'nombre de plan repetido',
  },
  E10: {
    metodo: 'post',
    ruta: '/membresias',
    cuerpo: { idVehiculo: 2, idPlan: 1, pago: { metodo: 'efectivo', valorRecibido: 200000 } },
    quien: 'admin',
    esperado: [422],
    detalles: true,
    nota: 'RN-23: una moto no puede usar un plan de carros',
  },
};

registrar('010 membresias', casos);
module.exports = { modulo: '010-membresias', casos };
