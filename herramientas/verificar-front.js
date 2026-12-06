// Herramienta de desarrollo. Verifica el frontend (frontend/src):
//   1. que cada import relativo exista y exporte los nombres importados;
//   2. que cada página (src/pages/<pagina>.js) use solo ids que existen en su HTML (src/pages/<pagina>.html), sumando
//      los ids que usa el marco común si la página lo lleva;
//   3. que cada script y hoja de estilos que cargan las páginas y las vitrinas exista;
//   4. la estructura Atomic Design: cada componente de src/{atoms,molecules,organisms,templates}/<nombre>/ tiene su
//      <nombre>.html (vitrina) y al menos su <nombre>.css o su <nombre>.js.
// Uso (desde la raíz del repo): node herramientas/verificar-front.js "$(pwd)/frontend"
const fs = require('node:fs');
const path = require('node:path');

const raiz = process.argv[2];
const src = path.join(raiz, 'src');
const archivos = [];
(function recorrer(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) recorrer(p);
    else archivos.push(p);
  }
})(src);

let fallas = 0;
const falla = (...m) => {
  console.log(...m);
  fallas++;
};
const exportsDe = (archivo) => {
  const t = fs.readFileSync(archivo, 'utf8');
  return new Set([...t.matchAll(/export\s+(?:async\s+)?(?:function|const|class|let)\s+([\w$]+)/g)].map((m) => m[1]));
};

// 1. imports
for (const a of archivos.filter((f) => f.endsWith('.js'))) {
  const t = fs.readFileSync(a, 'utf8');
  for (const m of t.matchAll(/import\s*\{([^}]+)\}\s*from\s*'(\.[^']+)'/g)) {
    const destino = path.join(path.dirname(a), m[2]);
    if (!fs.existsSync(destino)) {
      falla('IMPORT ROTO', path.relative(src, a), m[2]);
      continue;
    }
    const disponibles = exportsDe(destino);
    for (const nombre of m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
      if (!disponibles.has(nombre)) falla('EXPORT FALTA', path.relative(src, a), nombre, m[2]);
    }
  }
}

// 2. ids de cada página
const leer = (rel) => fs.readFileSync(path.join(src, rel), 'utf8');
const comunes = [
  'templates/app-layout/app-layout.js',
  'organisms/navbar/navbar.js',
  'molecules/user-menu/user-menu.js',
  'organisms/modal/modal.js',
  'molecules/toast/toast.js',
].map(leer).join('\n');
const paginas = fs.readdirSync(path.join(src, 'pages')).filter((f) => f.endsWith('.html'));
let revisadas = 0;
for (const html of paginas) {
  const js = html.replace(/\.html$/, '.js');
  if (!fs.existsSync(path.join(src, 'pages', js))) continue;
  const marcado = leer(`pages/${html}`);
  let codigo = leer(`pages/${js}`);
  if (codigo.includes('montarMarco')) codigo += comunes;
  const ids = new Set([...codigo.matchAll(/(?:\$|getElementById|clonar)\('([\w-]+)'\)/g)].map((m) => m[1]));
  for (const id of ids) if (!marcado.includes(`id="${id}"`)) falla('ID FALTA', html, id);
  revisadas++;
}

// 3. recursos que cargan los HTML
for (const a of archivos.filter((f) => f.endsWith('.html'))) {
  const t = fs.readFileSync(a, 'utf8');
  for (const m of t.matchAll(/(?:src|href)="(\/(?:src|assets)\/[^"#?]+)/g)) {
    if (!fs.existsSync(path.join(raiz, m[1]))) falla('RECURSO FALTA', path.relative(src, a), m[1]);
  }
}

// 4. estructura Atomic Design
let componentes = 0;
for (const nivel of ['atoms', 'molecules', 'organisms', 'templates']) {
  for (const nombre of fs.readdirSync(path.join(src, nivel))) {
    const dir = path.join(src, nivel, nombre);
    if (!fs.statSync(dir).isDirectory()) continue;
    componentes++;
    const tiene = (ext) => fs.existsSync(path.join(dir, `${nombre}.${ext}`));
    if (!tiene('html')) falla('SIN VITRINA', `${nivel}/${nombre}`);
    if (!tiene('css') && !tiene('js')) falla('SIN CSS NI JS', `${nivel}/${nombre}`);
  }
}

console.log(`${componentes} componentes, ${paginas.length} páginas (${revisadas} con su JS)`);
console.log(fallas ? `FALLAS ${fallas}` : 'TODO_OK');
