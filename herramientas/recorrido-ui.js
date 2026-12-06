// Herramienta de desarrollo · recorrido automatizado de la interfaz (rúbrica C8). Abre Microsoft Edge sin ventana
// (Chrome DevTools Protocol, sin dependencias), inicia sesión con cada rol contra el backend real y recorre cada
// pantalla en escritorio (1366 px) y móvil (375 px). En cada una revisa:
//   1. que no haya excepciones de JavaScript ni respuestas de la API con error inesperado;
//   2. que la página no se desborde a lo ancho;
//   3. que no aparezcan «undefined», «NaN» ni «[object Object]»;
//   4. que la pantalla final sea la esperada (sin redirección al login ni a «sin acceso»).
// Además ejecuta escenarios de error (credenciales inválidas, formulario vacío, 401, 403, 404) y guarda capturas JPEG.
//
// Uso (servidor en marcha y BD sembrada; conviene correr antes Newman para tener facturas, incidencias y tickets):
//   node herramientas/recorrido-ui.js http://localhost:3000 frontend/docs/pruebas-ui   → capturas + resultados.json
//   node herramientas/recorrido-ui.js http://localhost:3000 <carpeta> --estilos       → solo estilos calculados
//                                                                                        (para comparar dos versiones)
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const [, , BASE = 'http://localhost:3000', SALIDA = 'frontend/docs/pruebas-ui', ...banderas] = process.argv;
const SOLO_ESTILOS = banderas.includes('--estilos');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) =>
  fs.existsSync(p)
);
const PUERTO = 9333;
const ANCHOS = [
  { nombre: 'escritorio', width: 1366, height: 900, mobile: false },
  { nombre: 'movil', width: 375, height: 812, mobile: true },
];
const CLAVE_SESION = 'parqueadero.sesion';
const USUARIOS = {
  admin: { tipoDocumento: 'CC', numeroDocumento: '1000000001', contrasena: 'Admin2026*' },
  operador: { tipoDocumento: 'CC', numeroDocumento: '1000000002', contrasena: 'Operador2026*' },
  cliente: { tipoDocumento: 'CC', numeroDocumento: '1000000004', contrasena: 'Cliente2026*' },
};

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ API (datos para las páginas de detalle)
async function api(ruta, { token, method = 'GET', body } = {}) {
  const r = await fetch(`${BASE}/api/v1${ruta}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return r.json();
}

// ------------------------------------------------------------------ cliente CDP mínimo
async function conectar() {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'parko-edge-'));
  const edge = spawn(EDGE, [`--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, '--headless=new', '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], {
    stdio: 'ignore',
  });
  let objetivo;
  for (let i = 0; i < 50 && !objetivo; i++) {
    await espera(200);
    try {
      objetivo = (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {
      /* Edge todavía arranca */
    }
  }
  if (!objetivo) throw new Error('No se pudo abrir Edge en modo de depuración.');
  const ws = new WebSocket(objetivo.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let siguiente = 0;
  const pendientes = new Map();
  const oyentes = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendientes.has(m.id)) {
      const { resolver, rechazar } = pendientes.get(m.id);
      pendientes.delete(m.id);
      if (m.error) rechazar(new Error(m.error.message));
      else resolver(m.result);
    } else if (m.method) {
      for (const o of oyentes) o(m.method, m.params);
    }
  });
  const enviar = (method, params = {}) =>
    new Promise((resolver, rechazar) => {
      siguiente += 1;
      pendientes.set(siguiente, { resolver, rechazar });
      ws.send(JSON.stringify({ id: siguiente, method, params }));
    });
  const cerrar = () => {
    ws.close();
    edge.kill();
  };
  return { enviar, alEvento: (f) => oyentes.push(f), cerrar };
}

// ------------------------------------------------------------------ recorrido
async function main() {
  if (!EDGE) throw new Error('No se encontró Microsoft Edge.');
  fs.mkdirSync(path.join(SALIDA, 'capturas'), { recursive: true });

  const sesiones = {};
  for (const [rol, credenciales] of Object.entries(USUARIOS)) {
    const r = await api('/auth/login', { method: 'POST', body: credenciales });
    if (!r.ok) throw new Error(`No se pudo iniciar sesión como ${rol}: ${r.error?.message}`);
    sesiones[rol] = r.data;
  }
  const admin = sesiones.admin.token;
  const primero = async (ruta, campo) => (await api(ruta, { token: admin })).data?.[0]?.[campo];
  const ids = {
    factura: await primero('/facturas?limit=1', 'idFactura'),
    incidencia: await primero('/incidencias?limit=1', 'idIncidencia'),
    ticket: (await api('/movimientos?estado=cerrado&limit=1', { token: admin })).data?.[0]?.ticket?.codigo,
  };

  const PAGINAS = {
    publico: [
      ['index', '/'],
      ['login', '/login.html'],
      ['registro', '/registro.html'],
      ['recuperar', '/recuperar.html'],
      ['restablecer', '/restablecer.html?token=enlace-de-prueba'],
    ],
    admin: [
      ['tablero', '/tablero.html'],
      ['movimientos', '/movimientos.html'],
      ['facturas', '/facturas.html'],
      ...(ids.factura ? [['factura', `/factura.html?id=${ids.factura}`]] : []),
      ...(ids.ticket ? [['ticket', `/ticket.html?codigo=${ids.ticket}`]] : []),
      ['caja', '/caja.html'],
      ['celdas', '/celdas.html'],
      ['vehiculos', '/vehiculos.html'],
      ['vehiculo-detalle', '/vehiculo-detalle.html?id=1'],
      ['membresias', '/membresias.html'],
      ['reservas', '/reservas.html'],
      ['incidencias', '/incidencias.html'],
      ...(ids.incidencia ? [['incidencia', `/incidencia.html?id=${ids.incidencia}`]] : []),
      ['usuarios', '/usuarios.html'],
      ['usuario-detalle', '/usuario-detalle.html?id=4'],
      ['parqueaderos', '/parqueaderos.html'],
      ['parqueadero-detalle', '/parqueadero-detalle.html?id=1'],
      ['pico-placa', '/pico-placa.html'],
      ['festivos', '/festivos.html'],
      ['tarifas', '/tarifas.html'],
      ['planes', '/planes.html'],
      ['descuentos', '/descuentos.html'],
      ['roles', '/roles.html'],
      ['rol-detalle', '/rol-detalle.html?id=2'],
      ['permisos', '/permisos.html'],
      ['reportes', '/reportes.html'],
      ['alertas', '/alertas.html'],
      ['notificaciones', '/notificaciones.html'],
      ['mi-perfil', '/mi-perfil.html'],
      ['cambiar-contrasena', '/cambiar-contrasena.html'],
    ],
    operador: [
      ['movimientos', '/movimientos.html'],
      ['celdas', '/celdas.html'],
      ['vehiculos', '/vehiculos.html'],
      ['reservas', '/reservas.html'],
      ['descuentos', '/descuentos.html'],
    ],
    cliente: [
      ['disponibilidad', '/disponibilidad.html'],
      ['mis-vehiculos', '/mis-vehiculos.html'],
      ['mis-facturas', '/mis-facturas.html'],
      ['mi-membresia', '/mi-membresia.html'],
      ['mis-reservas', '/mis-reservas.html'],
      ['tarifas', '/tarifas.html'],
      ['notificaciones', '/notificaciones.html'],
      ['mi-perfil', '/mi-perfil.html'],
    ],
  };

  // Escenarios de error: [nombre, rol, ruta, acción en la página (o null), pantalla final esperada]
  const ESCENARIOS = [
    [
      'login-credenciales-invalidas',
      'publico',
      '/login.html',
      "document.getElementById('numero-documento').value='1000000001';document.getElementById('contrasena').value='Incorrecta123*';document.getElementById('login-boton').click();",
      '/login.html',
    ],
    ['login-campos-vacios', 'publico', '/login.html', "document.getElementById('login-boton').click();", '/login.html'],
    ['registro-campos-vacios', 'publico', '/registro.html', "document.querySelector('form [type=submit], form button:not([type=button])').click();", '/registro.html'],
    ['sesion-vencida-401', 'vencida', '/tablero.html', null, '/login.html'],
    ['sin-permiso-403-cliente-en-usuarios', 'cliente', '/usuarios.html', null, '/disponibilidad.html'],
    ['pagina-no-encontrada-404', 'publico', '/no-existe', null, '/no-existe'],
    ...['usuarios', 'vehiculos', 'parqueaderos', 'roles', 'planes', 'descuentos', 'festivos'].map((p) => [
      `${p}-formulario-vacio`,
      'admin',
      `/${p}.html`,
      "document.getElementById('accion-nuevo').click();setTimeout(()=>document.querySelector('dialog[open] [type=submit]')?.click(),300);",
      `/${p}.html`,
    ]),
  ];

  const cdp = await conectar();
  const { enviar } = cdp;
  await enviar('Page.enable');
  await enviar('Runtime.enable');
  await enviar('Network.enable');
  // Sin animaciones para que las capturas y los estilos sean estables.
  await enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  let enVuelo = 0;
  let ultimoCambio = Date.now();
  let excepciones = [];
  let erroresApi = [];
  cdp.alEvento((metodo, p) => {
    if (metodo === 'Network.requestWillBeSent') {
      enVuelo++;
      ultimoCambio = Date.now();
    } else if (metodo === 'Network.loadingFinished' || metodo === 'Network.loadingFailed') {
      enVuelo = Math.max(0, enVuelo - 1);
      ultimoCambio = Date.now();
    } else if (metodo === 'Network.responseReceived' && p.response.url.includes('/api/v1/') && p.response.status >= 400) {
      erroresApi.push(`${p.response.status} ${new URL(p.response.url).pathname}`);
    } else if (metodo === 'Runtime.exceptionThrown') {
      excepciones.push(p.exceptionDetails.exception?.description?.split('\n')[0] ?? p.exceptionDetails.text);
    }
  });
  const evaluar = async (expresion) => (await enviar('Runtime.evaluate', { expression: expresion, returnByValue: true, awaitPromise: true })).result.value;
  const quieta = async () => {
    const inicio = Date.now();
    while (Date.now() - inicio < 10000) {
      await espera(150);
      if (enVuelo === 0 && Date.now() - ultimoCambio > 700) return;
    }
  };
  const ir = async (ruta) => {
    await enviar('Page.navigate', { url: BASE + ruta });
    await espera(300);
    await quieta();
  };
  const ponerSesion = async (rol) => {
    await ir('/404.html');
    const valor = rol === 'publico' ? null : rol === 'vencida' ? { ...sesiones.admin, token: 'token-vencido' } : sesiones[rol];
    await evaluar(valor ? `sessionStorage.setItem(${JSON.stringify(CLAVE_SESION)}, ${JSON.stringify(JSON.stringify(valor))})` : 'sessionStorage.clear()');
  };
  const revisar = async () =>
    evaluar(`(() => {
      const texto = document.body.innerText;
      return {
        ruta: location.pathname,
        desborde: document.documentElement.scrollWidth > window.innerWidth + 1,
        textoRaro: ['undefined', 'NaN', '[object Object]'].filter((t) => texto.includes(t)),
        titulo: document.title,
        encabezado: (document.querySelector('main h1, h1, main .molecule-empty-state strong')?.textContent ?? '').trim(),
        // Mensajes visibles: errores de campo, alertas (error o información) y avisos.
        mensajes: [...document.querySelectorAll('.molecule-field-error, .molecule-alert p, .molecule-toast')]
          .filter((e) => e.offsetParent !== null && e.textContent.trim())
          .map((e) => e.textContent.trim().replace(/\\s+/g, ' '))
          .filter((t, i, a) => a.indexOf(t) === i)
          .slice(0, 4),
      };
    })()`);
  // Estilos calculados por combinación de clases (no dependen de los textos ni del número de filas).
  const estilos = () =>
    evaluar(`(() => {
      const props = ['display','position','color','background-color','background-image','font-family','font-size','font-weight',
        'text-transform','letter-spacing','padding','margin','border','border-radius','box-shadow','gap','grid-template-columns',
        'flex-direction','align-items','justify-content','overflow-x','text-align','line-height','min-width','max-width','opacity','z-index'];
      const mapa = {};
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('svg') && el.tagName !== 'svg') continue;
        const clave = el.tagName + '.' + [...el.classList].sort().join('.');
        if (mapa[clave]) continue;
        const cs = getComputedStyle(el);
        mapa[clave] = props.map((p) => cs.getPropertyValue(p)).join('|');
      }
      return mapa;
    })()`);
  const capturar = async (nombre) => {
    const { data } = await enviar('Page.captureScreenshot', { format: 'jpeg', quality: 60 });
    fs.writeFileSync(path.join(SALIDA, 'capturas', `${nombre}.jpg`), Buffer.from(data, 'base64'));
  };

  const resultados = [];
  const todosEstilos = {};
  for (const ancho of ANCHOS) {
    await enviar('Emulation.setDeviceMetricsOverride', { width: ancho.width, height: ancho.height, deviceScaleFactor: 1, mobile: ancho.mobile });
    for (const [rol, paginas] of Object.entries(PAGINAS)) {
      await ponerSesion(rol);
      for (const [nombre, ruta] of paginas) {
        excepciones = [];
        erroresApi = [];
        await ir(ruta);
        const r = await revisar();
        const esperada = ruta === '/' ? '/' : ruta.split('?')[0];
        const ok = r.ruta.replace(/\.html$/, '') === esperada.replace(/\.html$/, '') && !r.desborde && !r.textoRaro.length && !excepciones.length && !erroresApi.length;
        resultados.push({ tipo: 'pantalla', rol, pagina: nombre, ancho: ancho.nombre, ok, ...r, excepciones, erroresApi });
        if (SOLO_ESTILOS) todosEstilos[`${rol}/${nombre}/${ancho.nombre}`] = await estilos();
        else await capturar(`${rol}-${nombre}-${ancho.nombre}`);
        process.stdout.write(ok ? '.' : 'x');
      }
    }
    if (SOLO_ESTILOS) continue;
    for (const [nombre, rol, ruta, accion, esperada] of ESCENARIOS) {
      await ponerSesion(rol);
      excepciones = [];
      erroresApi = [];
      await ir(ruta);
      if (accion) {
        await evaluar(accion);
        await espera(500);
        await quieta();
      }
      const r = await revisar();
      // Si el escenario actúa sobre la página (enviar un formulario), debe quedar a la vista al menos un mensaje de error.
      const conMensaje = !accion || r.mensajes.length > 0;
      const ok = r.ruta.replace(/\.html$/, '') === esperada.replace(/\.html$/, '') && !excepciones.length && !r.desborde && conMensaje;
      resultados.push({ tipo: 'error', escenario: nombre, rol, ancho: ancho.nombre, ok, ...r, excepciones, erroresApi });
      await capturar(`error-${nombre}-${ancho.nombre}`);
      process.stdout.write(ok ? '.' : 'x');
    }
  }
  cdp.cerrar();
  console.log();
  if (SOLO_ESTILOS) {
    fs.writeFileSync(path.join(SALIDA, 'estilos.json'), JSON.stringify(todosEstilos, null, 1));
  } else {
    fs.writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(resultados, null, 2));
  }
  const fallas = resultados.filter((r) => !r.ok);
  for (const f of fallas) console.log('FALLA', JSON.stringify(f));
  console.log(`${resultados.length} revisiones, ${fallas.length} fallas`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
