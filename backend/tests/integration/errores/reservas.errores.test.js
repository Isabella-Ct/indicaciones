// Escenarios de error E01–E10 · spec 012 Reservas (HU-52…HU-55).
const { registrar } = require('../../setup/errores');
const { app, request, tokenDe, auth } = require('../../setup/helpers');

/** Fecha local de Bogotá `dias` días adelante, a la hora indicada (AAAA-MM-DDTHH:MM). */
function enDias(dias, hora = '10:00') {
  const d = new Date(Date.now() - 5 * 3600000 + dias * 86400000);
  return `${d.toISOString().slice(0, 10)}T${hora}`;
}

const casos = {
  E01: { metodo: 'post', ruta: '/reservas', cuerpo: {}, quien: 'admin', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/reservas', cuerpo: { idVehiculo: 'x', fechaHoraInicio: 'mañana temprano' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'patch', ruta: '/reservas/abc/cancelacion', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/reservas', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/reservas', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/reservas', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'get', ruta: '/reservas', quien: 'cliente', esperado: [403], nota: 'el listado del personal exige reservas.ver' },
  E07: {
    metodo: 'post',
    ruta: '/reservas',
    cuerpo: () => ({ idVehiculo: 3, fechaHoraInicio: enDias(3, '03:00'), idParqueadero: 1 }),
    quien: 'cliente',
    esperado: [403],
    nota: 'RNF-PRI-02: el Cliente no reserva con el vehículo de otro cliente',
  },
  E08: { metodo: 'patch', ruta: '/reservas/999999/cancelacion', quien: 'admin', esperado: [404] },
  E09: {
    metodo: 'post',
    ruta: '/reservas',
    quien: 'admin',
    esperado: [409],
    nota: 'RN-26: el vehículo ya tiene una reserva cruzada',
    cuerpo: async () => {
      const cuerpo = { idVehiculo: 4, fechaHoraInicio: enDias(2, '03:00'), idParqueadero: 1 };
      const primera = await request(app).post('/api/v1/reservas').set(auth(await tokenDe('admin'))).send(cuerpo);
      if (primera.status !== 201) throw new Error(`Preparación: ${primera.status} ${JSON.stringify(primera.body)}`);
      return cuerpo;
    },
  },
  E10: {
    metodo: 'post',
    ruta: '/reservas',
    cuerpo: () => ({ idVehiculo: 1, fechaHoraInicio: enDias(30), idParqueadero: 1 }),
    quien: 'admin',
    esperado: [422],
    detalles: true,
    nota: 'RN-26: máximo 7 días de anticipación',
  },
};

registrar('012 reservas', casos);
module.exports = { modulo: '012-reservas', casos };
