// Escenarios de error E01–E10 · spec 014 Monitoreo, placas y alertas (HU-59…HU-62): lecturas, alertas y notificaciones.
const { registrar } = require('../../setup/errores');
const { app, request, tokenDe, auth } = require('../../setup/helpers');

// Clave de integración de desarrollo y pruebas (CLAVE_INTEGRACION_PLACAS vacía → valor por defecto).
const CLAVE = { 'X-Clave-Integracion': 'parko-desarrollo-clave-placas' };

const casos = {
  E01: { metodo: 'post', ruta: '/lecturas-placa', cuerpo: {}, encabezados: CLAVE, quien: 'sin-token', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/lecturas-placa', cuerpo: { placa: '1', confianza: 'alta', idPuerta: 'x' }, encabezados: CLAVE, quien: 'sin-token', esperado: [422], detalles: true },
  E03: { metodo: 'patch', ruta: '/alertas/abc/lectura', quien: 'admin', esperado: [422], detalles: true },
  E04: [
    { metodo: 'get', ruta: '/alertas', quien: 'sin-token', esperado: [401], nota: 'API protegida por JWT' },
    { metodo: 'post', ruta: '/lecturas-placa', cuerpo: { placa: 'ABC123', confianza: 90, idPuerta: 1 }, quien: 'sin-token', esperado: [401], nota: 'sin clave de integración' },
  ],
  E05: [
    { metodo: 'get', ruta: '/alertas', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/alertas', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
    { metodo: 'post', ruta: '/lecturas-placa', cuerpo: { placa: 'ABC123', confianza: 90, idPuerta: 1 }, encabezados: { 'X-Clave-Integracion': 'clave-equivocada' }, quien: 'sin-token', esperado: [401], nota: 'clave de integración inválida' },
  ],
  E06: { metodo: 'get', ruta: '/lecturas-placa', quien: 'cliente', esperado: [403] },
  E07: { metodo: 'patch', ruta: '/notificaciones/999999/lectura', quien: 'cliente', esperado: [403, 404], nota: 'RNF-PRI-02: la notificación de otro usuario no se revela (404)' },
  E08: { metodo: 'patch', ruta: '/alertas/999999/lectura', quien: 'admin', esperado: [404] },
  E09: {
    metodo: 'patch',
    quien: 'admin',
    esperado: [409, 422],
    nota: 'la lectura ya fue descartada',
    ruta: async () => {
      const lectura = await request(app)
        .post('/api/v1/lecturas-placa')
        .set(CLAVE)
        .send({ placa: 'ZZZ901', confianza: 40, idPuerta: 1 });
      if (lectura.status !== 201) throw new Error(`Preparación: ${lectura.status} ${JSON.stringify(lectura.body)}`);
      const id = lectura.body.data.idLectura;
      const descarte = await request(app).patch(`/api/v1/lecturas-placa/${id}/descarte`).set(auth(await tokenDe('admin'))).send({});
      if (descarte.status !== 200) throw new Error(`Preparación: ${descarte.status} ${JSON.stringify(descarte.body)}`);
      return `/lecturas-placa/${id}/descarte`;
    },
    cuerpo: {},
  },
  E10: { metodo: 'post', ruta: '/lecturas-placa', cuerpo: { placa: 'ABC123', confianza: 90, idPuerta: 999999 }, encabezados: CLAVE, quien: 'sin-token', esperado: [404, 422], nota: 'la puerta de la lectura debe existir (RF-MON-01)' },
};

registrar('014 monitoreo-alertas', casos);
module.exports = { modulo: '014-monitoreo-alertas', casos };
