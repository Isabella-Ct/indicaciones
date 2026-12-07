// Herramienta de desarrollo: abre Swagger UI de Tarifas (/api-docs/tarifas/) en Microsoft Edge sin ventana, la
// autoriza con el token del Administrador, ejecuta cada escenario con «Try it out» → «Execute» y captura la
// operación con su respuesta real. Comprueba que el código HTTP sea el esperado.
// Uso (servidor corriendo y BD sembrada): node herramientas/capturas-swagger.js http://localhost:3000 backend/docs/swagger/capturas
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const [, , BASE = 'http://localhost:3000', SALIDA = 'backend/docs/swagger/capturas'] = process.argv;
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) =>
  fs.existsSync(p)
);
const PUERTO = 9334;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// Escenarios: [archivo, método, ruta del contrato, parámetros, cuerpo JSON (o null), código esperado, sin token]
const ESCENARIOS = [
  ['01-get-tarifas-vigentes-publico-200', 'get', '/tarifas', { vigentes: 'true' }, null, 200],
  ['02-get-tarifas-listado-admin-200', 'get', '/tarifas', { tipoVehiculo: 'carro', limit: '10' }, null, 200],
  ['03-get-tarifas-sin-token-401', 'get', '/tarifas', { tipoVehiculo: 'moto' }, null, 401, true],
  ['04-post-tarifas-cuerpo-vacio-422', 'post', '/tarifas', {}, '{}', 422],
  ['05-patch-estado-no-existe-404', 'patch', '/tarifas/{id}/estado', { id: '99999' }, '{ "estado": "inactivo" }', 404],
];

async function conectar() {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'parko-swagger-'));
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
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendientes.has(m.id)) {
      const { resolver, rechazar } = pendientes.get(m.id);
      pendientes.delete(m.id);
      if (m.error) rechazar(new Error(m.error.message));
      else resolver(m.result);
    }
  });
  const enviar = (method, params = {}) =>
    new Promise((resolver, rechazar) => {
      siguiente += 1;
      pendientes.set(siguiente, { resolver, rechazar });
      ws.send(JSON.stringify({ id: siguiente, method, params }));
    });
  return {
    enviar,
    cerrar: () => {
      ws.close();
      edge.kill();
    },
  };
}

async function main() {
  if (!EDGE) throw new Error('No se encontró Microsoft Edge.');
  fs.mkdirSync(SALIDA, { recursive: true });
  const login = await (
    await fetch(`${BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipoDocumento: 'CC', numeroDocumento: '1000000001', contrasena: 'Admin2026*' }),
    })
  ).json();
  if (!login.ok) throw new Error(`No se pudo iniciar sesión: ${login.error?.message}`);
  const token = login.data.token;

  const { enviar, cerrar } = await conectar();
  const evaluar = async (expresion) => (await enviar('Runtime.evaluate', { expression: expresion, returnByValue: true, awaitPromise: true })).result.value;
  const capturar = async (nombre, clip) => {
    const { data } = await enviar('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
    fs.writeFileSync(path.join(SALIDA, `${nombre}.png`), Buffer.from(data, 'base64'));
  };
  const esperarA = async (expresion, ms = 15000) => {
    const inicio = Date.now();
    while (Date.now() - inicio < ms) {
      if (await evaluar(`!!(${expresion})`)) return true;
      await espera(200);
    }
    return false;
  };

  try {
    await enviar('Page.enable');
    await enviar('Runtime.enable');
    await enviar('Emulation.setDeviceMetricsOverride', { width: 1366, height: 1000, deviceScaleFactor: 1, mobile: false });
    // Autorización persistida de Swagger UI (persistAuthorization): equivale a pegar el token en «Authorize».
    await enviar('Page.navigate', { url: `${BASE}/api-docs/tarifas/` });
    await esperarA("document.readyState === 'complete'");
    const autorizacion = { bearerAuth: { name: 'bearerAuth', schema: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, value: token } };
    await evaluar(`localStorage.setItem('authorized', ${JSON.stringify(JSON.stringify(autorizacion))})`);
    // Carga limpia: pasa por about:blank para no seguir trabajando sobre la página anterior mientras recarga.
    const abrir = async () => {
      await enviar('Page.navigate', { url: 'about:blank' });
      await esperarA("location.href === 'about:blank'");
      await enviar('Page.navigate', { url: `${BASE}/api-docs/tarifas/` });
      if (!(await esperarA("document.querySelectorAll('.opblock').length > 0"))) throw new Error('Swagger UI no cargó el contrato.');
      await espera(600);
    };
    const guardarToken = (activo) => evaluar(activo ? `localStorage.setItem('authorized', ${JSON.stringify(JSON.stringify(autorizacion))})` : "localStorage.removeItem('authorized')");
    await abrir();
    await espera(500);
    await capturar('00-swagger-ui-tarifas');

    let fallas = 0;
    for (const [nombre, metodo, ruta, parametros, cuerpo, esperado, sinToken = false] of ESCENARIOS) {
      // Página nueva para cada escenario; en el de 401 se quita el token de «Authorize».
      await guardarToken(!sinToken);
      await abrir();
      const selector = `[...document.querySelectorAll('.opblock-${metodo}')].find((o) => o.querySelector('.opblock-summary-path')?.getAttribute('data-path') === ${JSON.stringify(ruta)})`;
      // Swagger UI tarda en enlazar los eventos: se insiste hasta que la operación se abre.
      for (let i = 0; i < 10 && !(await evaluar(`!!${selector}.querySelector('.try-out__btn')`)); i++) {
        await evaluar(`${selector}.querySelector('.opblock-summary-control').click()`);
        await esperarA(`${selector}.querySelector('.try-out__btn')`, 1500);
      }
      await evaluar(`${selector}.querySelector('.try-out__btn').click()`);
      await esperarA(`${selector}.querySelector('.execute')`);
      // Escribe los parámetros y el cuerpo como lo haría una persona (los campos son de React).
      const listo = await evaluar(`(() => {
        const op = ${selector};
        const escribir = (el, valor) => {
          const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
          Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, valor);
          el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        };
        for (const [p, v] of Object.entries(${JSON.stringify(parametros)})) {
          const campo = op.querySelector('tr[data-param-name="' + p + '"] input, tr[data-param-name="' + p + '"] select');
          if (!campo) return 'falta el parámetro ' + p;
          escribir(campo, v);
        }
        const texto = ${JSON.stringify(cuerpo)};
        if (texto !== null) {
          const area = op.querySelector('textarea.body-param__text');
          if (!area) return 'falta el cuerpo';
          escribir(area, texto);
        }
        return 'ok';
      })()`);
      if (listo !== 'ok') throw new Error(`${nombre}: ${listo}`);
      await espera(300);
      await evaluar(`${selector}.querySelector('.execute').click()`);
      await esperarA(`${selector}.querySelector('.live-responses-table tbody .response-col_status')`, 20000);
      await espera(400);
      const estado = Number(await evaluar(`${selector}.querySelector('.live-responses-table tbody .response-col_status').textContent.trim().slice(0, 3)`));
      // La captura no muestra el token: se oculta el comando curl (lleva la cabecera Authorization) y se recorta
      // hasta el final de la respuesta real (sin la documentación estática de respuestas posibles).
      await evaluar(`document.querySelectorAll('.curl-command').forEach((c) => { c.style.display = 'none'; c.previousElementSibling?.tagName === 'H4' && (c.previousElementSibling.style.display = 'none'); })`);
      const caja = await evaluar(`(() => { const op = ${selector}; const r = op.getBoundingClientRect(); const fin = op.querySelector('.live-responses-table').getBoundingClientRect().bottom; return { x: 0, y: r.top + scrollY, width: 1366, height: Math.min(fin - r.top + 16, 4000) }; })()`);
      await capturar(nombre, caja);
      const ok = estado === esperado;
      if (!ok) fallas++;
      console.log(`${ok ? 'OK   ' : 'FALLA'} ${nombre}: ${metodo.toUpperCase()} ${ruta} → ${estado} (esperado ${esperado})`);
    }
    await guardarToken(true);
    console.log(fallas ? `FALLAS ${fallas}` : 'TODO_OK');
  } finally {
    cerrar();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
