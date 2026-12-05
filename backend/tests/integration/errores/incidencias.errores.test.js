// Escenarios de error E01–E10 · spec 013 Incidencias (HU-56…HU-58).
const { registrar } = require('../../setup/errores');
const { app, request, tokenDe, auth } = require('../../setup/helpers');

const datos = { tipo: 'rayon', placa: 'ABC123', fechaHoraEvento: '2026-11-27T09:40', descripcion: 'Rayón en la puerta del conductor al maniobrar' };

async function crearIncidencia() {
  const res = await request(app).post('/api/v1/incidencias').set(auth(await tokenDe('operador'))).send(datos);
  if (res.status !== 201) throw new Error(`Preparación: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data.idIncidencia;
}

const casos = {
  E01: { metodo: 'post', ruta: '/incidencias', cuerpo: {}, quien: 'operador', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/incidencias', cuerpo: { tipo: 'x', placa: '1', fechaHoraEvento: 'ayer', descripcion: 'a' }, quien: 'operador', esperado: [422], detalles: true },
  E03: { metodo: 'get', ruta: '/incidencias/abc', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/incidencias', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/incidencias', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/incidencias', quien: 'token-revocado:supervisor', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/incidencias', cuerpo: datos, quien: 'cliente', esperado: [403] },
  E07: { metodo: 'get', ruta: '/incidencias/1', quien: 'cliente', esperado: [403, 404], nota: 'el Cliente no consulta incidencias' },
  E08: { metodo: 'get', ruta: '/incidencias/999999', quien: 'admin', esperado: [404] },
  E09: {
    metodo: 'patch',
    quien: 'admin',
    esperado: [409],
    nota: 'RN-28: la incidencia ya está cerrada',
    ruta: async () => {
      const id = await crearIncidencia();
      const cierre = await request(app).patch(`/api/v1/incidencias/${id}/cierre`).set(auth(await tokenDe('admin'))).send({ solucion: 'Se pulió y repintó la puerta' });
      if (cierre.status !== 200) throw new Error(`Preparación: ${cierre.status} ${JSON.stringify(cierre.body)}`);
      return `/incidencias/${id}/cierre`;
    },
    cuerpo: { solucion: 'Cierre repetido' },
  },
  E10: {
    metodo: 'patch',
    quien: 'admin',
    esperado: [422],
    detalles: true,
    nota: 'RN-28: no se cierra sin solución',
    ruta: async () => `/incidencias/${await crearIncidencia()}/cierre`,
    cuerpo: {},
  },
};

registrar('013 incidencias', casos);
module.exports = { modulo: '013-incidencias', casos };
