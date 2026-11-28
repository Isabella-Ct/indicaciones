// Carpeta «016 Festivos y pico y placa» (quickstart.md § Colección Postman). Cada ejecución crea un festivo manual en
// una fecha aleatoria de 2050–2095 (no toca el pico y placa de hoy) y lo deja desactivado, así la carpeta se puede
// correr varias veces seguidas. La sincronización llama de verdad a la API externa Nager.Date: con red responde 200;
// sin red, 502/503/504 sin cambiar nada (los casos simulados de cada error están en Jest).
const FECHA_ALEATORIA = [
  'const anio = 2050 + Math.floor(Math.random() * 46);',
  "const mes = String(1 + Math.floor(Math.random() * 12)).padStart(2, '0');",
  "const dia = String(1 + Math.floor(Math.random() * 28)).padStart(2, '0');",
  "pm.collectionVariables.set('fechaFestivo', anio + '-' + mes + '-' + dia);",
];

module.exports = {
  nombre: '016 Festivos y pico y placa',
  descripcion: 'Propuesta (TBD-03) — HU-67..HU-69. API externa Nager.Date. Ejecutar con la BD sembrada.',
  casos: [
    // ------------------------------------------------------------ consultar (HU-69 E1)
    {
      nombre: 'HU-69 GET /festivos?anio=2027 — 200 por fecha con origen y estado',
      metodo: 'GET',
      ruta: '/festivos?anio=2027&limit=50',
      token: 'tokenOperador',
      status: 200,
      pruebas: [
        "pm.test('año en meta', () => pm.expect(cuerpo.meta).to.include({ anio: 2027, page: 1, limit: 50 }));",
        "pm.test('festivos de 2027', () => pm.expect(cuerpo.data.length).to.be.above(0));",
        "pm.test('Año Nuevo primero', () => pm.expect(cuerpo.data[0]).to.include({ fecha: '2027-01-01', nombre: 'Año Nuevo', diaSemana: 'viernes' }));",
        "pm.test('ordenados por fecha', () => { const f = cuerpo.data.map((x) => x.fecha); pm.expect(f).to.eql([...f].sort()); });",
        "pm.test('origen y estado', () => cuerpo.data.forEach((x) => { pm.expect(['nager', 'manual']).to.include(x.fuente); pm.expect(['activo', 'inactivo']).to.include(x.estado); }));",
      ],
    },
    {
      nombre: 'HU-69 GET /festivos?anio=1990 — 422 año fuera de rango',
      metodo: 'GET',
      ruta: '/festivos?anio=1990',
      token: 'tokenAdmin',
      status: 422,
      code: 'VALIDACION',
    },
    {
      nombre: 'HU-69 GET /festivos — 401 sin token',
      metodo: 'GET',
      ruta: '/festivos',
      status: 401,
    },

    // ------------------------------------------------------------ día manual (HU-69 E2)
    {
      nombre: 'HU-69 POST /festivos — 201 manual y activo',
      metodo: 'POST',
      ruta: '/festivos',
      token: 'tokenAdmin',
      antes: FECHA_ALEATORIA,
      body: { fecha: '{{fechaFestivo}}', nombre: 'Día cívico Postman' },
      status: 201,
      pruebas: [
        "pm.test('manual y activo', () => pm.expect(cuerpo.data).to.include({ fecha: pm.collectionVariables.get('fechaFestivo'), nombre: 'Día cívico Postman', fuente: 'manual', estado: 'activo' }));",
        "pm.test('con el día de la semana', () => pm.expect(cuerpo.data.diaSemana).to.be.a('string'));",
      ],
      guardar: { idFestivo: 'cuerpo.data.idFestivo' },
    },
    {
      nombre: 'HU-69 POST /festivos — 409 fecha repetida',
      metodo: 'POST',
      ruta: '/festivos',
      token: 'tokenAdmin',
      body: { fecha: '{{fechaFestivo}}', nombre: 'Otro nombre' },
      status: 409,
      code: 'FESTIVO_DUPLICADO',
    },
    {
      nombre: 'HU-69 POST /festivos — 422 fecha que no existe y nombre corto',
      metodo: 'POST',
      ruta: '/festivos',
      token: 'tokenAdmin',
      body: { fecha: '2090-02-30', nombre: 'ab' },
      status: 422,
      code: 'VALIDACION',
      pruebas: ["pm.test('dos campos con error', () => pm.expect(cuerpo.error.details.map((d) => d.campo)).to.include.members(['fecha', 'nombre']));"],
    },
    {
      nombre: 'HU-69 POST /festivos — 403 Operador',
      metodo: 'POST',
      ruta: '/festivos',
      token: 'tokenOperador',
      body: { fecha: '2090-01-02', nombre: 'Día del operador' },
      status: 403,
    },

    // ------------------------------------------------------------ activar / desactivar (HU-69 E3)
    {
      nombre: 'HU-69 PATCH /festivos/:id/estado — 200 desactivado',
      metodo: 'PATCH',
      ruta: '/festivos/{{idFestivo}}/estado',
      token: 'tokenAdmin',
      body: { estado: 'inactivo' },
      status: 200,
      pruebas: ["pm.test('inactivo', () => pm.expect(cuerpo.data).to.include({ estado: 'inactivo', fuente: 'manual' }));"],
    },
    {
      nombre: 'HU-69 PATCH /festivos/:id/estado — 422 estado inválido',
      metodo: 'PATCH',
      ruta: '/festivos/{{idFestivo}}/estado',
      token: 'tokenAdmin',
      body: { estado: 'borrado' },
      status: 422,
      code: 'VALIDACION',
    },
    {
      nombre: 'HU-69 PATCH /festivos/999999/estado — 404',
      metodo: 'PATCH',
      ruta: '/festivos/999999/estado',
      token: 'tokenAdmin',
      body: { estado: 'activo' },
      status: 404,
      code: 'FESTIVO_NO_ENCONTRADO',
    },
    {
      nombre: 'HU-69 PATCH /festivos/:id/estado — 403 Operador',
      metodo: 'PATCH',
      ruta: '/festivos/{{idFestivo}}/estado',
      token: 'tokenOperador',
      body: { estado: 'activo' },
      status: 403,
    },

    // ------------------------------------------------------------ sincronizar con Nager.Date (HU-67)
    {
      nombre: 'HU-67 POST /festivos/sincronizacion — 200 (o 502/503/504 si Nager.Date no responde)',
      metodo: 'POST',
      ruta: '/festivos/sincronizacion',
      token: 'tokenAdmin',
      body: { anio: 2027 },
      status: [200, 502, 503, 504],
      pruebas: [
        "if (pm.response.code === 200) {",
        "  pm.test('conteo de la sincronización', () => pm.expect(cuerpo.data).to.have.all.keys('anio', 'recibidos', 'agregados', 'actualizados', 'sinCambios'));",
        "  pm.test('no duplica los de la semilla', () => pm.expect(cuerpo.data.recibidos).to.eql(cuerpo.data.agregados + cuerpo.data.actualizados + cuerpo.data.sinCambios));",
        "} else {",
        "  pm.test('error de la API externa', () => pm.expect(['FESTIVOS_RESPUESTA_INVALIDA', 'FESTIVOS_NO_DISPONIBLE', 'FESTIVOS_TIEMPO_AGOTADO']).to.include(cuerpo.error.code));",
        "}",
      ],
    },
    {
      nombre: 'HU-67 POST /festivos/sincronizacion — 422 año 1999',
      metodo: 'POST',
      ruta: '/festivos/sincronizacion',
      token: 'tokenAdmin',
      body: { anio: 1999 },
      status: 422,
      code: 'VALIDACION',
    },
    {
      nombre: 'HU-67 POST /festivos/sincronizacion — 403 Operador',
      metodo: 'POST',
      ruta: '/festivos/sincronizacion',
      token: 'tokenOperador',
      body: { anio: 2027 },
      status: 403,
    },

    // ------------------------------------------------------------ pico y placa de hoy (HU-68 E2)
    {
      nombre: 'HU-68 GET /restricciones-placa/hoy — 200 con el festivo de hoy (o null)',
      metodo: 'GET',
      ruta: '/restricciones-placa/hoy',
      token: 'tokenCliente',
      status: 200,
      pruebas: [
        "pm.test('trae el campo festivo', () => pm.expect(cuerpo.data).to.have.property('festivo'));",
        "if (cuerpo.data.festivo) pm.test('mensaje de festivo', () => pm.expect(cuerpo.data.mensaje).to.eql('Festivo: sin pico y placa (' + cuerpo.data.festivo.nombre + ')'));",
      ],
    },
  ],
};
