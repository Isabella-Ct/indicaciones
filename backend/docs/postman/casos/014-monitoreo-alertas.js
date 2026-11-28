// Carpeta «014 Monitoreo y alertas» (quickstart.md § Colección Postman, research R-09). El servicio de reconocimiento
// se autentica con {{claveIntegracion}} (la de desarrollo, en local.postman_environment.json). Usa la puerta 1
// (Carrera 43, mixta) de la semilla y una placa de carro libre de pico y placa hoy; la entrada que abre la cierra.
// Los avisos de membresía, la permanencia de 24 h y los reintentos de correo dependen del reloj y se prueban en Jest.
const CLAVE = [{ key: 'X-Clave-Integracion', value: '{{claveIntegracion}}' }];

const PLACA_LIBRE = [
  "const base = pm.environment.get('baseUrl');",
  "const letra = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));",
  "pm.sendRequest({ url: base + '/restricciones-placa/hoy', header: { Authorization: 'Bearer ' + pm.collectionVariables.get('tokenOperador') } }, (err, res) => {",
  "  const hoy = res.json().data;",
  "  const prohibidos = hoy.tipos.carro ? hoy.tipos.carro.digitos : [];",
  "  const libres = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !prohibidos.includes(d));",
  "  const placa = () => letra() + letra() + letra() + Math.floor(Math.random() * 10) + Math.floor(Math.random() * 10) + libres[Math.floor(Math.random() * libres.length)];",
  "  pm.collectionVariables.set('placaLectura', placa());",
  "  pm.collectionVariables.set('placaDudosa', placa());",
  "});",
];

module.exports = {
  nombre: '014 Monitoreo y alertas',
  descripcion: 'SRS B.1 §4.14 — HU-59..HU-62. Ejecutar con la BD sembrada; usa la hora real del servidor.',
  casos: [
    // ------------------------------------------------------------ lecturas (HU-59)
    {
      nombre: 'HU-59 POST /lecturas-placa — 201 al 95 % (no dudosa)',
      metodo: 'POST',
      ruta: '/lecturas-placa',
      encabezados: CLAVE,
      antes: PLACA_LIBRE,
      body: { placa: '{{placaLectura}}', confianza: 95, idPuerta: 1 },
      status: 201,
      pruebas: ["pm.test('pendiente y no dudosa', () => pm.expect(cuerpo.data).to.include({ estado: 'pendiente', dudosa: false }));"],
      guardar: { idLectura: 'cuerpo.data.idLectura' },
    },
    {
      nombre: 'HU-59 POST /lecturas-placa — 201 al 70 % (dudosa)',
      metodo: 'POST',
      ruta: '/lecturas-placa',
      encabezados: CLAVE,
      body: { placa: '{{placaDudosa}}', confianza: 70, idPuerta: 1 },
      status: 201,
      pruebas: ["pm.test('dudosa', () => pm.expect(cuerpo.data.dudosa).to.eql(true));"],
      guardar: { idLecturaDudosa: 'cuerpo.data.idLectura' },
    },
    { nombre: 'HU-59 POST /lecturas-placa — 401 sin clave', metodo: 'POST', ruta: '/lecturas-placa', body: { placa: 'ABC123', confianza: 95, idPuerta: 1 }, status: 401, code: 'CLAVE_INTEGRACION_INVALIDA' },
    {
      nombre: 'HU-59 POST /lecturas-placa — 401 clave errada',
      metodo: 'POST',
      ruta: '/lecturas-placa',
      encabezados: [{ key: 'X-Clave-Integracion', value: 'clave-errada' }],
      body: { placa: 'ABC123', confianza: 95, idPuerta: 1 },
      status: 401,
      code: 'CLAVE_INTEGRACION_INVALIDA',
    },
    { nombre: 'HU-59 POST /lecturas-placa — 422 confianza 120', metodo: 'POST', ruta: '/lecturas-placa', encabezados: CLAVE, body: { placa: 'ABC123', confianza: 120, idPuerta: 1 }, status: 422, code: 'VALIDACION' },
    {
      nombre: 'HU-59 GET /lecturas-placa?puerta=1&estado=pendiente — 200 la más reciente primero',
      metodo: 'GET',
      ruta: '/lecturas-placa?puerta=1&estado=pendiente',
      token: 'tokenOperador',
      status: 200,
      pruebas: ["pm.test('la dudosa es la más reciente', () => pm.expect(cuerpo.data[0].idLectura).to.eql(Number(pm.collectionVariables.get('idLecturaDudosa'))));"],
    },
    { nombre: 'GET /lecturas-placa — 403 cliente', metodo: 'GET', ruta: '/lecturas-placa', token: 'tokenCliente', status: 403, code: 'SIN_PERMISO' },
    {
      nombre: 'HU-59 POST /movimientos — 409 lectura dudosa sin confirmar',
      metodo: 'POST',
      ruta: '/movimientos',
      token: 'tokenOperador',
      body: { placa: '{{placaDudosa}}', tipo: 'carro', idPuerta: 1, idLectura: '{{idLecturaDudosa}}' },
      status: 409,
      code: 'LECTURA_POR_CONFIRMAR',
    },
    {
      nombre: 'HU-59 POST /movimientos — 201 con la lectura confirmada',
      metodo: 'POST',
      ruta: '/movimientos',
      token: 'tokenOperador',
      body: { placa: '{{placaDudosa}}', tipo: 'carro', idPuerta: 1, idLectura: '{{idLecturaDudosa}}', confirmarLectura: true },
      status: 201,
      guardar: { idMovLectura: 'cuerpo.data.idMovimiento' },
    },
    { nombre: 'POST /movimientos/:id/salida — 200 cierra la entrada de la lectura', metodo: 'POST', ruta: '/movimientos/{{idMovLectura}}/salida', token: 'tokenOperador', body: { idPuerta: 3 }, status: 200 },
    {
      nombre: 'HU-59 PATCH /lecturas-placa/:id/descarte — 200',
      metodo: 'PATCH',
      ruta: '/lecturas-placa/{{idLectura}}/descarte',
      token: 'tokenOperador',
      status: 200,
      pruebas: ["pm.test('descartada', () => pm.expect(cuerpo.data.estado).to.eql('descartada'));"],
    },
    { nombre: 'HU-59 PATCH /lecturas-placa/:id/descarte — 409 ya descartada', metodo: 'PATCH', ruta: '/lecturas-placa/{{idLectura}}/descarte', token: 'tokenOperador', status: 409, code: 'LECTURA_NO_PENDIENTE' },

    // ------------------------------------------------------------ alertas (HU-60)
    {
      nombre: 'HU-60 GET /alertas?tipo=lectura_dudosa — 200 con enlace y no leídas',
      metodo: 'GET',
      ruta: '/alertas?tipo=lectura_dudosa&limit=5',
      token: 'tokenAdmin',
      status: 200,
      pruebas: [
        "pm.test('la de la lectura dudosa', () => pm.expect(cuerpo.data[0].referencia).to.eql('lectura:' + pm.collectionVariables.get('idLecturaDudosa')));",
        "pm.test('enlace y noLeidas', () => { pm.expect(cuerpo.data[0].enlace).to.eql('/movimientos.html'); pm.expect(cuerpo.meta).to.have.property('noLeidas'); });",
      ],
      guardar: { idAlerta: 'cuerpo.data[0].idAlerta' },
    },
    { nombre: 'GET /alertas — 403 operador', metodo: 'GET', ruta: '/alertas', token: 'tokenOperador', status: 403, code: 'SIN_PERMISO' },
    {
      nombre: 'HU-60 PATCH /alertas/:id/lectura — 200 leída',
      metodo: 'PATCH',
      ruta: '/alertas/{{idAlerta}}/lectura',
      token: 'tokenAdmin',
      status: 200,
      pruebas: ["pm.test('leída', () => pm.expect(cuerpo.data.leida).to.eql(true));"],
    },
    { nombre: 'HU-60 PATCH /alertas/999999/lectura — 404', metodo: 'PATCH', ruta: '/alertas/999999/lectura', token: 'tokenAdmin', status: 404, code: 'ALERTA_NO_ENCONTRADA' },

    // ------------------------------------------------------------ mis notificaciones (HU-62)
    {
      nombre: 'HU-62 GET /usuarios/me/notificaciones — 200 la más reciente primero',
      metodo: 'GET',
      ruta: '/usuarios/me/notificaciones?limit=50',
      token: 'tokenCliente',
      status: 200,
      pruebas: [
        "const fechas = cuerpo.data.map((n) => n.fecha);",
        "pm.test('orden descendente', () => pm.expect(fechas).to.eql([...fechas].sort().reverse()));",
        "pm.test('noLeidas', () => pm.expect(cuerpo.meta).to.have.property('noLeidas'));",
        "if (cuerpo.data.length) pm.collectionVariables.set('idNotificacion', cuerpo.data[0].idNotificacion);",
      ],
    },
    { nombre: 'GET /usuarios/me/notificaciones — 401 sin sesión', metodo: 'GET', ruta: '/usuarios/me/notificaciones', status: 401 },
    {
      nombre: 'HU-62 PATCH /notificaciones/:id/lectura — 200 la propia queda leída',
      metodo: 'PATCH',
      ruta: '/notificaciones/{{idNotificacion}}/lectura',
      token: 'tokenCliente',
      status: 200,
      pruebas: ["pm.test('leída', () => pm.expect(cuerpo.data.leida).to.eql(true));"],
    },
    { nombre: 'HU-62 PATCH /notificaciones/:id/lectura — 404 la de otro usuario', metodo: 'PATCH', ruta: '/notificaciones/{{idNotificacion}}/lectura', token: 'tokenOperador', status: 404, code: 'NOTIFICACION_NO_ENCONTRADA' },
  ],
};
