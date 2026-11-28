// Carpeta «015 Reportes e indicadores» (quickstart.md § Colección Postman, research R-08). Usa la hora real: el rango
// es el mes en curso (Bogotá), que ya tiene los movimientos, facturas e incidencias de las carpetas anteriores. Solo
// lee: se puede correr varias veces seguidas. Las exportaciones CSV y PDF se revisan por su tipo de contenido.
const PREPARAR = [
  "const hoy = new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);",
  "pm.collectionVariables.set('hoyRep', hoy);",
  "pm.collectionVariables.set('inicioMesRep', hoy.slice(0, 8) + '01');",
];

const RANGO = 'desde={{inicioMesRep}}&hasta={{hoyRep}}';
const reporte = (nombre, ruta, pruebas = []) => ({ nombre, metodo: 'GET', ruta, token: 'tokenAdmin', status: 200, pruebas: ["pm.test('columnas y filas', () => pm.expect(cuerpo.data).to.include.keys('titulo', 'columnas', 'filas'));", ...pruebas] });
const archivo = (nombre, ruta, tipo) => ({
  nombre,
  metodo: 'GET',
  ruta,
  token: 'tokenAdmin',
  status: 200,
  binario: true,
  pruebas: [`pm.test('${tipo}', () => pm.expect(pm.response.headers.get('Content-Type')).to.include('${tipo}'));`, "pm.test('descarga', () => pm.expect(pm.response.headers.get('Content-Disposition')).to.include('attachment'));"],
});

module.exports = {
  nombre: '015 Reportes e indicadores',
  descripcion: 'SRS B.1 §4.15 — HU-63..HU-66. Ejecutar con la BD sembrada y después de las carpetas anteriores; usa la hora real.',
  casos: [
    // ------------------------------------------------------------ operativos (HU-63)
    {
      ...reporte('HU-63 GET /reportes/usuarios — 200 sin datos de autenticación', '/reportes/usuarios?limit=100', [
        "pm.test('sin contraseña', () => pm.expect(JSON.stringify(cuerpo)).to.not.match(/contrasena|\\$2[aby]\\$/i));",
        "pm.test('paginado', () => pm.expect(cuerpo.meta).to.include.keys('page', 'limit', 'total'));",
      ]),
      antes: PREPARAR,
    },
    archivo('HU-63 GET /reportes/usuarios?formato=csv — 200 CSV', '/reportes/usuarios?formato=csv', 'text/csv'),
    archivo('HU-63 GET /reportes/usuarios?formato=pdf — 200 PDF', '/reportes/usuarios?formato=pdf', 'application/pdf'),
    { nombre: 'HU-63 GET /reportes/usuarios — 403 operador', metodo: 'GET', ruta: '/reportes/usuarios', token: 'tokenOperador', status: 403, code: 'SIN_PERMISO' },
    { nombre: 'HU-63 GET /reportes/usuarios — 403 cliente', metodo: 'GET', ruta: '/reportes/usuarios', token: 'tokenCliente', status: 403, code: 'SIN_PERMISO' },
    reporte('HU-63 GET /reportes/vehiculos — 200 con propietario', '/reportes/vehiculos', ["pm.test('columna propietario', () => pm.expect(cuerpo.data.columnas.map((c) => c.clave)).to.include('propietario'));"]),
    reporte('HU-63 GET /reportes/entradas — 200 del mes', `/reportes/entradas?${RANGO}`, ["pm.test('fecha, hora, placa, puerta y celda', () => pm.expect(cuerpo.data.columnas.map((c) => c.clave)).to.include.members(['fecha', 'hora', 'placa', 'puerta', 'celda']));"]),
    { nombre: 'HU-63 GET /reportes/entradas — 422 sin rango', metodo: 'GET', ruta: '/reportes/entradas', token: 'tokenAdmin', status: 422, code: 'VALIDACION' },
    {
      nombre: 'HU-63 GET /reportes/salidas — 422 rango invertido',
      metodo: 'GET',
      ruta: '/reportes/salidas?desde={{hoyRep}}&hasta=2020-01-01',
      token: 'tokenAdmin',
      status: 422,
      code: 'VALIDACION',
      pruebas: ["pm.test('campo hasta', () => pm.expect(cuerpo.error.details[0].campo).to.eql('hasta'));"],
    },
    reporte('HU-63 GET /reportes/salidas — 200 del mes', `/reportes/salidas?${RANGO}`),
    reporte('HU-63 GET /reportes/incidencias — 200 del mes', `/reportes/incidencias?${RANGO}`, ["pm.test('código, tipo, vehículo, fecha y estado', () => pm.expect(cuerpo.data.columnas.map((c) => c.clave)).to.include.members(['codigo', 'tipo', 'placa', 'fecha', 'estado']));"]),

    // ------------------------------------------------------------ ocupación y uso (HU-64)
    reporte('HU-64 GET /reportes/restringidos — 200 con rechazos', '/reportes/restringidos?fecha={{hoyRep}}', ["pm.test('resumen y rechazos', () => { pm.expect(cuerpo.data.resumen).to.include.keys('total', 'rechazados'); pm.expect(cuerpo.data).to.have.property('rechazos'); });"]),
    { nombre: 'HU-64 GET /reportes/restringidos — 422 fecha inválida', metodo: 'GET', ruta: '/reportes/restringidos?fecha=2026-02-30', token: 'tokenAdmin', status: 422, code: 'VALIDACION' },
    reporte('HU-64 GET /reportes/ocupacion-diaria — 200 por tipo', '/reportes/ocupacion-diaria?fecha={{hoyRep}}', ["pm.test('carro y moto', () => pm.expect(cuerpo.data.filas.map((f) => f.tipo)).to.eql(['carro', 'moto']));"]),
    reporte('HU-64 GET /reportes/celdas-top — 200 máximo 10', `/reportes/celdas-top?${RANGO}`, ["pm.test('top 10', () => pm.expect(cuerpo.data.filas.length).to.be.at.most(10));"]),
    reporte('HU-64 GET /reportes/vehiculos-top — 200 máximo 10', `/reportes/vehiculos-top?${RANGO}`, ["pm.test('top 10', () => pm.expect(cuerpo.data.filas.length).to.be.at.most(10));"]),
    reporte('HU-64 GET /reportes/horas-pico — 200 tabla de calor 7 × 24', `/reportes/horas-pico?${RANGO}`, ["pm.test('168 celdas', () => pm.expect(cuerpo.data.calor.length).to.eql(168));"]),
    {
      nombre: 'HU-64 GET /reportes/horas-pico — 422 más de 92 días',
      metodo: 'GET',
      ruta: '/reportes/horas-pico?desde=2026-01-01&hasta=2026-12-31',
      token: 'tokenAdmin',
      status: 422,
      code: 'VALIDACION',
    },

    // ------------------------------------------------------------ financiero (HU-65)
    reporte('HU-65 GET /reportes/ingresos — 200 total, número, promedio y distribuciones', `/reportes/ingresos?${RANGO}`, [
      "pm.test('resumen', () => pm.expect(cuerpo.data.resumen).to.include.keys('total', 'numero', 'promedio', 'porMetodo', 'porTipoVehiculo', 'porConcepto'));",
      "pm.test('anuladas aparte', () => pm.expect(cuerpo.data.anuladas.every((f) => f.estado === 'anulada')).to.eql(true));",
      "pm.test('el total no incluye anuladas', () => pm.expect(cuerpo.data.resumen.total).to.eql(cuerpo.data.filas.filter((f) => f.estado === 'emitida').reduce((s, f) => s + f.valor, 0)));",
    ]),
    archivo('HU-65 GET /reportes/ingresos?formato=csv — 200 una fila por factura', `/reportes/ingresos?${RANGO}&formato=csv`, 'text/csv'),

    // ------------------------------------------------------------ tablero (HU-66)
    {
      nombre: 'HU-66 GET /indicadores — 200 hoy',
      metodo: 'GET',
      ruta: '/indicadores',
      token: 'tokenAdmin',
      status: 200,
      pruebas: ["pm.test('indicadores', () => pm.expect(cuerpo.data).to.include.keys('ocupacionActual', 'entradas', 'salidas', 'ingresos', 'ingresosHoy', 'ingresosMes', 'tiempoPromedioMinutos', 'membresiasActivas', 'incidenciasAbiertas'));"],
    },
    {
      nombre: 'HU-66 GET /indicadores?periodo=mes_anterior — 200 recalculado',
      metodo: 'GET',
      ruta: '/indicadores?periodo=mes_anterior',
      token: 'tokenAdmin',
      status: 200,
      pruebas: ["pm.test('periodo del mes anterior', () => pm.expect(cuerpo.data.periodo.clave).to.eql('mes_anterior'));", "pm.test('números', () => pm.expect(cuerpo.data.entradas).to.be.a('number'));"],
    },
    { nombre: 'HU-66 GET /indicadores — 422 periodo inválido', metodo: 'GET', ruta: '/indicadores?periodo=anio', token: 'tokenAdmin', status: 422, code: 'VALIDACION' },
    { nombre: 'HU-66 GET /indicadores — 403 operador', metodo: 'GET', ruta: '/indicadores', token: 'tokenOperador', status: 403, code: 'SIN_PERMISO' },
  ],
};
