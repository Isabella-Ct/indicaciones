// Herramienta de desarrollo: convierte frontend/docs/pruebas-ui/resultados.json (lo escribe recorrido-ui.js) en la lista de
// verificación frontend/docs/pruebas-ui.md: cada pantalla por rol en escritorio y a 375 px, y los escenarios de error con el
// mensaje que vio el usuario. Enlaza las capturas de frontend/docs/pruebas-ui/capturas/.
// Uso (desde la raíz del repo): node herramientas/informe-pruebas-ui.js
const fs = require('node:fs');
const path = require('node:path');

const DOCS = path.join(__dirname, '..', 'frontend', 'docs');
const resultados = JSON.parse(fs.readFileSync(path.join(DOCS, 'pruebas-ui', 'resultados.json'), 'utf8'));
const fecha = fs.statSync(path.join(DOCS, 'pruebas-ui', 'resultados.json')).mtime.toLocaleDateString('sv-SE', { timeZone: 'America/Bogota' });

const ROLES = { publico: 'Sin sesión', admin: 'Administrador', operador: 'Operador', cliente: 'Cliente', vencida: 'Sesión vencida' };
const marca = (r) => (r ? (r.ok ? '✅' : '❌') : '—');
const captura = (nombre, ancho) => `[${ancho === 'escritorio' ? 'escritorio' : '375 px'}](pruebas-ui/capturas/${nombre}-${ancho}.jpg)`;
const celda = (t) => String(t).replace(/\|/g, '\\|');

// Qué hace cada escenario de error y qué debe pasar (los nombres los define recorrido-ui.js).
const ESCENARIOS = {
  'login-credenciales-invalidas': ['Iniciar sesión con una contraseña errada', 'Sigue en el login con un mensaje genérico (401, no dice qué dato falló)'],
  'login-campos-vacios': ['Enviar el login sin datos', 'Errores bajo cada campo; no se llama a la API'],
  'registro-campos-vacios': ['Enviar el registro de cliente vacío', 'Errores bajo cada campo obligatorio; no se llama a la API'],
  'sesion-vencida-401': ['Abrir el tablero con un token vencido', 'La API responde 401, se borra la sesión y vuelve al login con el aviso de sesión vencida'],
  'sin-permiso-403-cliente-en-usuarios': ['El cliente abre /usuarios.html', 'No ve la pantalla: se le lleva a su inicio (Disponibilidad); la API respondería 403'],
  'pagina-no-encontrada-404': ['Abrir una ruta que no existe', 'Página 404 de PARKO con enlace de regreso, sin trazas'],
};
const formulario = (p) => [`Abrir «Nuevo» en ${p} y guardar vacío`, 'Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API'];

const pantallas = resultados.filter((r) => r.tipo === 'pantalla');
const errores = resultados.filter((r) => r.tipo === 'error');
const claves = [...new Set(pantallas.map((r) => `${r.rol}/${r.pagina}`))];
const buscar = (lista, filtro, ancho) => lista.find((r) => filtro(r) && r.ancho === ancho);
const fallas = resultados.filter((r) => !r.ok).length;

const lineas = [];
const L = (t = '') => lineas.push(t);

L('# PARKO · Pruebas de interfaz (frontend)');
L();
L(`Recorrido de **cada pantalla con su rol**, en **escritorio (1366 px)** y **móvil (375 px)**, más los **escenarios de error**. Última ejecución: **${fecha}**, sobre la semilla de \`npm run db:reset\` y los datos que deja \`npm run test:api\` (Newman).`);
L();
L(`**Resultado:** ${resultados.length} revisiones, ${fallas} fallas (${claves.length} pantallas × 2 anchos y ${errores.length / 2} escenarios de error × 2 anchos).`);
L();
L('## Cómo se hace');
L();
L('`herramientas/recorrido-ui.js` maneja Microsoft Edge sin ventana (Chrome DevTools Protocol). Inicia sesión por la API con cada rol, guarda la sesión en `sessionStorage` como lo hace el login, abre cada pantalla en los dos anchos, espera a que terminen las peticiones y revisa:');
L();
L('1. que la pantalla final sea la esperada (no hubo redirección inesperada);');
L('2. que no haya excepciones de JavaScript ni respuestas de la API con error (4xx/5xx) en las pantallas de éxito;');
L('3. que la página no se desborde a lo ancho (el mapa y las tablas hacen scroll dentro de su contenedor);');
L('4. que no aparezcan los textos `undefined`, `NaN` ni `[object Object]`;');
L('5. en los escenarios de error, que el usuario vea al menos un mensaje (error de campo, alerta o aviso);');
L('6. y guarda una captura de pantalla de cada caso en [`pruebas-ui/capturas/`](pruebas-ui/capturas/).');
L();
L('Para repetirlo (con `npm run dev` corriendo):');
L();
L('```bash');
L('cd backend && npm run db:reset && npm run test:api && cd ..');
L('node herramientas/recorrido-ui.js http://localhost:3000 frontend/docs/pruebas-ui');
L('node herramientas/informe-pruebas-ui.js   # vuelve a escribir este archivo');
L('```');
L();
L('La prueba manual en el navegador (escritorio y 375 px, con las herramientas de desarrollo) puede seguir el mismo orden de esta lista.');
L();
L('Leyenda: ✅ sin observaciones · ❌ problema (ver detalle) · — no aplica.');
L();
L('## 1. Pantallas por rol (casos de éxito)');
L();
L('| Pantalla | Rol | Escritorio | 375 px | Capturas |');
L('|---|---|:-:|:-:|---|');
for (const clave of claves) {
  const [rol, pagina] = clave.split('/');
  const es = buscar(pantallas, (r) => r.rol === rol && r.pagina === pagina, 'escritorio');
  const mo = buscar(pantallas, (r) => r.rol === rol && r.pagina === pagina, 'movil');
  const nombre = (es ?? mo).titulo.replace(/^PARKO · /, '');
  const base = `${rol}-${pagina}`;
  L(`| ${celda(nombre)} (\`${pagina}\`) | ${ROLES[rol]} | ${marca(es)} | ${marca(mo)} | ${captura(base, 'escritorio')} · ${captura(base, 'movil')} |`);
}
L();
L('## 2. Escenarios de error');
L();
L('| Escenario | Qué se hace | Resultado esperado | Lo que vio el usuario | Escritorio | 375 px | Capturas |');
L('|---|---|---|---|:-:|:-:|---|');
for (const nombre of [...new Set(errores.map((r) => r.escenario))]) {
  const es = buscar(errores, (r) => r.escenario === nombre, 'escritorio');
  const mo = buscar(errores, (r) => r.escenario === nombre, 'movil');
  const [accion, esperado] = ESCENARIOS[nombre] ?? formulario(nombre.replace('-formulario-vacio', ''));
  // En el 403 basta con la pantalla a la que llegó (sus avisos propios no son del escenario).
  const mensajes = nombre.startsWith('sin-permiso') ? [] : es.mensajes;
  const visto = [es.encabezado && `**${es.encabezado}**`, ...mensajes].filter(Boolean).join(' · ') || `Pantalla ${es.ruta}`;
  const base = `error-${nombre}`;
  L(`| \`${nombre}\` | ${celda(accion)} | ${celda(esperado)} | ${celda(visto)} | ${marca(es)} | ${marca(mo)} | ${captura(base, 'escritorio')} · ${captura(base, 'movil')} |`);
}
L();
const conFalla = resultados.filter((r) => !r.ok);
if (conFalla.length) {
  L('## 3. Fallas');
  L();
  for (const r of conFalla) L(`- ${r.tipo === 'error' ? r.escenario : `${r.rol}/${r.pagina}`} (${r.ancho}): ruta ${r.ruta}, desborde ${r.desborde}, ${[...r.excepciones, ...r.erroresApi, ...r.textoRaro].join('; ')}`);
  L();
}
L('## Otras verificaciones del frontend');
L();
L('| Verificación | Comando | Qué comprueba |');
L('|---|---|---|');
L('| Reglas de código y de Atomic Design | `cd backend && npm run lint` | ESLint: sin `innerHTML`/`outerHTML`/`insertAdjacentHTML`, sin `console`, y cada nivel importa solo niveles inferiores (los componentes no llaman a la API) |');
L('| Estructura del frontend | `node herramientas/verificar-front.js "$(pwd)/frontend"` | Imports y exports, ids que usa cada página, recursos que cargan los HTML y que cada componente tenga su vitrina `.html` y su `.css` o `.js` |');
L('| API que consume el frontend | `cd backend && npm run test:api` | Colección Postman/Newman de los 16 módulos |');
L('| Vitrina de componentes | abrir `http://localhost:3000/src/vitrina.html` | Cada átomo, molécula, organismo y plantilla con un ejemplo real tomado de las páginas |');
L();

fs.writeFileSync(path.join(DOCS, 'pruebas-ui.md'), `${lineas.join('\n')}`);
console.log(`frontend/docs/pruebas-ui.md: ${claves.length} pantallas, ${errores.length / 2} escenarios, ${fallas} fallas`);
