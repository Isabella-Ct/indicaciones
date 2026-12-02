// Pruebas de integración de las notificaciones (spec 014: HU-61, HU-62). El correo va a la bandeja en memoria; para
// simular un correo caído se cambia el transporte por uno que falla.
const { pool } = require('../../src/config/database');
const membresias = require('../../src/modules/membresias/membresias.service');
const notificaciones = require('../../src/modules/notificaciones/notificaciones.service');
const { withTransaction } = require('../../src/config/database');
const { bandejaMemoria, vaciarBandeja, usarTransporte } = require('../../src/services/correo.service');
const { app, request, tokenDe, auth } = require('../setup/helpers');
const { crearVehiculo } = require('../setup/infraestructura');
const { crearSede, fijarReloj } = require('../setup/sede');
const { crearCliente, crearMembresia } = require('../setup/cobro');

let admin;
let operador;
let sede;
beforeAll(async () => {
  [admin, operador] = await Promise.all([tokenDe('admin'), tokenDe('operador')]);
  sede = await crearSede(admin, { carros: 2, motos: 1 });
});
beforeEach(() => {
  fijarReloj('2026-11-27T10:00:00-05:00');
  vaciarBandeja();
});
afterEach(() => {
  jest.restoreAllMocks();
  usarTransporte(undefined);
});

const api = (metodo, ruta, token = operador) => request(app)[metodo](`/api/v1${ruta}`).set(auth(token));
async function carroDe(idUsuario) {
  const v = await crearVehiculo();
  await pool.query('UPDATE vehiculo SET id_propietario = ? WHERE id_vehiculo = ?', [idUsuario, v.id]);
  return v;
}
const misNotificaciones = async (token, query = '') => (await api('get', `/usuarios/me/notificaciones${query}`, token)).body;

describe('HU-61 Notificar a los clientes', () => {
  test('HU-61 E1 la reserva confirmada y la cancelada llegan por correo y en la aplicación', async () => {
    const titular = await crearCliente();
    const v = await carroDe(titular.idUsuario);
    const r = await api('post', '/reservas', titular.token).send({ idVehiculo: v.id, fechaHoraInicio: '2026-11-28T09:00', idParqueadero: sede.idParqueadero });
    await api('patch', `/reservas/${r.body.data.idReserva}/cancelacion`, titular.token).expect(200);
    const { data } = await misNotificaciones(titular.token);
    expect(data.map((n) => [n.tipo, n.titulo, n.enviada])).toEqual([
      ['reserva', `Reserva ${r.body.data.codigo} cancelada`, true],
      ['reserva', `Reserva ${r.body.data.codigo} confirmada`, true],
    ]);
    expect(bandejaMemoria().map((c) => c.asunto)).toEqual([`PARKO · Reserva ${r.body.data.codigo} confirmada`, `PARKO · Reserva ${r.body.data.codigo} cancelada`]);
  });

  test('HU-61 E2 la membresía que vence en 5 días recibe el aviso una sola vez', async () => {
    const titular = await crearCliente();
    const v = await carroDe(titular.idUsuario);
    await crearMembresia({ idVehiculo: v.id, idCliente: titular.idUsuario, desde: '2026-11-15', hasta: '2026-12-14' });
    expect(await membresias.avisarVencimientos('2026-12-09')).toBe(0);
    expect(await membresias.avisarVencimientos('2026-12-10')).toBeGreaterThanOrEqual(1);
    await membresias.avisarVencimientos('2026-12-10');
    const { data } = await misNotificaciones(titular.token);
    expect(data.map((n) => [n.tipo, n.titulo])).toEqual([['membresia', `Membresía de ${v.placa} vence el 14/12/2026`]]);
    expect(bandejaMemoria().map((c) => c.asunto)).toContain(`PARKO · Membresía de ${v.placa} vence el 14/12/2026`);
  });

  test('HU-61 E3 la factura emitida a su nombre llega en PDF por correo y en la aplicación', async () => {
    const titular = await crearCliente();
    const v = await carroDe(titular.idUsuario);
    const [[plan]] = await pool.query("SELECT id_plan FROM plan_membresia WHERE nombre = 'Mensual carro'");
    const res = await api('post', '/membresias').send({ idVehiculo: v.id, idPlan: plan.id_plan, pago: { metodo: 'tarjeta', referencia: 'AUT-7788' } });
    expect(res.status).toBe(201);
    const numero = res.body.data.factura.numero;
    const correo = bandejaMemoria().find((c) => c.asunto === `PARKO · Factura ${numero}`);
    expect(correo.adjuntos).toEqual([expect.objectContaining({ nombre: `factura-${numero}.pdf`, tipo: 'application/pdf' })]);
    const { data } = await misNotificaciones(titular.token);
    expect(data[0]).toMatchObject({ tipo: 'factura', titulo: `Factura ${numero}`, enviada: true });
  });

  test('HU-61 E4 con el correo caído, tras 3 intentos queda solo en la aplicación y el fallo en la bitácora', async () => {
    const titular = await crearCliente();
    usarTransporte({ sendMail: () => Promise.reject(new Error('servidor de correo caído')) });
    const aviso = await withTransaction((conexion) =>
      notificaciones.crear(conexion, { idUsuario: titular.idUsuario, tipo: 'reserva', titulo: 'Aviso de prueba', mensaje: 'Mensaje con el correo caído' })
    );
    expect(await notificaciones.enviar([aviso])).toEqual([false]);
    await notificaciones.reintentar();
    await notificaciones.reintentar();
    await notificaciones.reintentar();
    const [[n]] = await pool.query('SELECT enviada, intentos_envio FROM notificacion WHERE id_notificacion = ?', [aviso.idNotificacion]);
    expect(n).toEqual({ enviada: 0, intentos_envio: 3 });
    const [[b]] = await pool.query("SELECT accion FROM bitacora WHERE entidad = 'notificacion' AND id_registro = ?", [aviso.idNotificacion]);
    expect(b.accion).toBe('fallo_correo');
    // Sigue en la aplicación.
    expect((await misNotificaciones(titular.token)).data[0]).toMatchObject({ titulo: 'Aviso de prueba', enviada: false, leida: false });
    // Con el correo de vuelta, ya no se reintenta.
    usarTransporte(undefined);
    await notificaciones.reintentar();
    expect(bandejaMemoria().map((c) => c.asunto)).not.toContain('PARKO · Aviso de prueba');
  });
});

describe('HU-62 Consultar mis notificaciones', () => {
  test('HU-62 E1 y E2 la más reciente primero con las no leídas; al abrirla queda leída; la ajena no se marca', async () => {
    const titular = await crearCliente();
    const otro = await crearCliente();
    for (const [hora, titulo] of [
      ['09:00', 'Primera'],
      ['09:30', 'Segunda'],
    ]) {
      fijarReloj(`2026-11-27T${hora}:00-05:00`);
      await withTransaction((conexion) => notificaciones.crear(conexion, { idUsuario: titular.idUsuario, tipo: 'datos', titulo, mensaje: `Notificación ${titulo}`, canal: 'app' }));
    }
    const lista = await misNotificaciones(titular.token);
    expect(lista.data.map((n) => n.titulo)).toEqual(['Segunda', 'Primera']);
    expect(lista.meta.noLeidas).toBe(2);
    expect(lista.data[0]).not.toHaveProperty('idUsuario');

    const id = lista.data[0].idNotificacion;
    expect((await api('patch', `/notificaciones/${id}/lectura`, otro.token)).status).toBe(404);
    const leida = await api('patch', `/notificaciones/${id}/lectura`, titular.token);
    expect(leida.body.data.leida).toBe(true);
    const despues = await misNotificaciones(titular.token, '?leida=false');
    expect(despues.data.map((n) => n.titulo)).toEqual(['Primera']);
    expect(despues.meta.noLeidas).toBe(1);
    expect((await request(app).get('/api/v1/usuarios/me/notificaciones')).status).toBe(401);
  });
});
