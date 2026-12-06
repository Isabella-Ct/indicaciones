// Herramienta de desarrollo: genera la vitrina (.html) de cada componente de frontend/src/{atoms,molecules,organisms,
// templates}/<nombre>/ con un ejemplo real tomado de las páginas (src/pages), las páginas que lo usan y el índice
// src/vitrina.html. Corre en Node; el resultado son .html estáticos que se versionan.
// Uso (desde la raíz del repo, después de armar-paginas.js): node herramientas/armar-vitrinas.js "$(pwd)/frontend"
const fs = require('node:fs');
const path = require('node:path');

const F = process.argv[2];
const SRC = path.join(F, 'src');
const PAGINAS = path.join(SRC, 'pages');
const NIVELES = { atoms: ['atom', 'Átomo', 'Átomos'], molecules: ['molecule', 'Molécula', 'Moléculas'], organisms: ['organism', 'Organismo', 'Organismos'], templates: ['template', 'Plantilla', 'Plantillas'] };
const VACIOS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// ------------------------------------------------------------------ árbol mínimo de elementos
function elementos(html) {
  const lista = [];
  const pila = [];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let m;
  while ((m = re.exec(html))) {
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      for (let i = pila.length - 1; i >= 0; i--) {
        if (pila[i].tag === tag) {
          pila[i].fin = re.lastIndex;
          pila.length = i;
          break;
        }
      }
      continue;
    }
    const atributos = m[3];
    const clase = (atributos.match(/\sclass="([^"]*)"/) || [])[1] || '';
    const id = (atributos.match(/\sid="([^"]*)"/) || [])[1] || '';
    const el = { tag, inicio: m.index, fin: re.lastIndex, clases: clase.split(/\s+/).filter(Boolean), id };
    lista.push(el);
    if (!VACIOS.has(tag) && !atributos.trim().endsWith('/')) pila.push(el);
  }
  return lista;
}
const paginas = fs
  .readdirSync(PAGINAS)
  .filter((f) => f.endsWith('.html'))
  .map((f) => {
    const html = fs.readFileSync(path.join(PAGINAS, f), 'utf8');
    return { archivo: f, html, els: elementos(html) };
  });
const pagina = (f) => paginas.find((p) => p.archivo === f);
const texto = (p, el) => p.html.slice(el.inicio, el.fin);
const ancestro = (p, el, prueba) => p.els.filter((a) => a.inicio < el.inicio && a.fin >= el.fin && prueba(a)).sort((a, b) => b.inicio - a.inicio)[0];

function porClase(clase, { exacta = true, preferir = [] } = {}) {
  const orden = [...preferir.map(pagina), ...paginas.filter((p) => !preferir.includes(p.archivo))];
  const candidatos = [];
  for (const p of orden) {
    for (const el of p.els) {
      const ok = exacta ? el.clases.includes(clase) : el.clases.some((c) => c === clase || c.startsWith(`${clase}--`));
      if (ok) candidatos.push({ p, el, largo: el.fin - el.inicio });
    }
  }
  return candidatos.find((c) => c.largo <= 7000) ?? candidatos.sort((a, b) => a.largo - b.largo)[0];
}
// Componente sin clase raíz propia en el marcado: el elemento más externo con una clase interna (<clase>-…).
function porPrefijo(clase) {
  for (const p of paginas) {
    const con = p.els.filter((e) => e.clases.some((c) => c.startsWith(`${clase}-`)));
    const externo = con.find((e) => !con.some((a) => a !== e && a.inicio < e.inicio && a.fin >= e.fin));
    if (externo) return { p, el: externo };
  }
  return null;
}
const porId = (archivo, id) => {
  const p = pagina(archivo);
  const el = p.els.find((e) => e.id === id);
  return el && { p, el };
};

const ESPECIALES = {
  'molecules/contrasena': () => {
    const r = porId('registro.html', 'registro-contrasena');
    return { p: r.p, el: ancestro(r.p, r.el, (a) => a.clases.includes('molecule-field')) };
  },
  'molecules/precio': () => {
    const p = pagina('facturas.html');
    return { p, el: p.els.find((e) => e.clases.includes('js-total')) };
  },
  'molecules/vigencia': () => {
    const p = pagina('mi-membresia.html');
    const el = p.els.find((e) => e.clases.includes('js-aviso'));
    return { p, el: ancestro(p, el, (a) => a.clases.includes('molecule-panel')) };
  },
  'organisms/comprobante': () => porId('factura.html', 'factura'),
  'organisms/formulario-pago': () => {
    const r = porId('membresias.html', 'suscripcion-metodo');
    return { p: r.p, el: ancestro(r.p, r.el, (a) => a.tag === 'form') };
  },
  'organisms/formulario-vehiculo': () => {
    const r = porId('vehiculos.html', 'vehiculo-placa');
    return { p: r.p, el: ancestro(r.p, r.el, (a) => a.tag === 'form') };
  },
  'organisms/tabla-reporte': () => porId('reportes.html', 'resultado-tabla'),
  'organisms/form': () => porClase('organism-form--grid', { preferir: ['festivos.html'] }),
};

// Marcado de una plantilla: la página sin datos, con marcadores donde van los organismos.
const HUECO = `<div class="molecule-page-head">
          <div>
            <h1>Título de la página</h1>
            <p>// Ruta › descripción de la pantalla</p>
          </div>
        </div>
        <section class="molecule-panel">
          <div class="molecule-panel-head"><h2>Organismo</h2></div>
          <div class="molecule-panel-body">
            <p class="vitrina-hueco">Aquí la página pone sus organismos: tabla de datos, formulario, mapa de celdas…</p>
          </div>
        </section>`;
function plantilla(archivo, selectorMain) {
  const p = pagina(archivo);
  let cuerpo = p.html.slice(p.html.indexOf('<body>') + 6, p.html.lastIndexOf('</body>'));
  // Sin datos: se quitan los <template>, los diálogos y los scripts; el contenido principal es un marcador.
  cuerpo = cuerpo.replace(/<template[\s\S]*?<\/template>/g, '').replace(/<dialog[\s\S]*?<\/dialog>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  const ini = cuerpo.indexOf(selectorMain);
  const abre = cuerpo.indexOf('>', ini) + 1;
  const cierra = cuerpo.indexOf('</main>', abre);
  cuerpo = `${cuerpo.slice(0, abre)}\n        ${HUECO}\n      ${cuerpo.slice(cierra)}`;
  return cuerpo.replace(/ hidden"/g, '"').replace(/class="hidden"/g, '');
}
const PLANTILLAS = {
  'app-layout': () => plantilla('tablero.html', '<main'),
  'auth-layout': () => plantilla('login.html', '<main'),
  'public-layout': () => plantilla('index.html', '<main'),
  'ticket-sheet': () => plantilla('ticket.html', '<main'),
};

function preparar(marcado, tag) {
  let m = marcado.replace(/^(<[^>]*class="[^"]*?)\s*\bhidden\b/, '$1').replace(/^<dialog\b/, '<dialog open');
  const envolver = { tr: ['<table class="organism-log-table"><tbody>', '</tbody></table>'], td: ['<table class="organism-log-table"><tbody><tr>', '</tr></tbody></table>'], th: ['<table class="organism-log-table"><thead><tr>', '</tr></thead></table>'], li: ['<ul>', '</ul>'], option: ['<select class="atom-select">', '</select>'] }[tag];
  if (envolver) m = envolver[0] + m + envolver[1];
  return m;
}
function descripcion(dir, nombre) {
  for (const ext of ['js', 'css']) {
    const f = path.join(dir, `${nombre}.${ext}`);
    if (!fs.existsSync(f)) continue;
    const t = fs.readFileSync(f, 'utf8');
    const comentarios = [...t.matchAll(/\/\*\*?([\s\S]*?)\*\/|^\/\/ (.*)$/gm)].map((m) => (m[1] ?? m[2]).replace(/^\s*\* ?/gm, '').trim());
    const util = comentarios.find((c) => !/^(Átomo|Molécula|Organismo|Plantilla) · [\w-]+ — estilos del componente/.test(c));
    if (util) return util.replace(/\s+/g, ' ');
  }
  return '';
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const indice = {};
let hechas = 0;
for (const [nivel, [prefijo, singular]] of Object.entries(NIVELES)) {
  indice[nivel] = [];
  for (const nombre of fs.readdirSync(path.join(SRC, nivel)).sort()) {
    const dir = path.join(SRC, nivel, nombre);
    if (!fs.statSync(dir).isDirectory()) continue;
    const clave = `${nivel}/${nombre}`;
    let muestra;
    let fuente = '';
    if (nivel === 'templates') {
      muestra = PLANTILLAS[nombre]();
    } else {
      const r = ESPECIALES[clave]?.() ?? porClase(`${prefijo}-${nombre}`) ?? porClase(`${prefijo}-${nombre}`, { exacta: false }) ?? porPrefijo(`${prefijo}-${nombre}`);
      if (!r?.el) {
        console.log('SIN EJEMPLO', clave);
        continue;
      }
      muestra = preparar(texto(r.p, r.el), r.el.tag);
      fuente = r.p.archivo;
    }
    const clase = `${prefijo}-${nombre}`;
    const rutaJs = path.posix.join('src', nivel, nombre, `${nombre}.js`);
    const usaJs = (p) => fs.existsSync(path.join(F, rutaJs)) && fs.existsSync(path.join(PAGINAS, p.archivo.replace('.html', '.js')));
    const usadoEn = paginas
      .filter((p) => p.html.includes(`${clase}"`) || p.html.includes(`${clase} `) || p.html.includes(`${clase}-`) || (usaJs(p) && fs.readFileSync(path.join(PAGINAS, p.archivo.replace('.html', '.js')), 'utf8').includes(`/${nombre}/${nombre}.js`)))
      .map((p) => p.archivo);
    const archivos = ['css', 'js'].filter((e) => fs.existsSync(path.join(dir, `${nombre}.${e}`))).map((e) => `${nombre}.${e}`);
    const desc = descripcion(dir, nombre);
    const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>PARKO · Vitrina · ${singular} ${nombre}</title>
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
    />
    <link rel="stylesheet" href="/assets/css/estilos.css" />
    <link rel="stylesheet" href="/assets/css/vitrina.css" />
  </head>
  <!-- Vitrina del componente: su marcado aislado, sin datos de la API ni JavaScript de página. -->
  <body class="vitrina">
    <header class="vitrina-cabecera">
      <p class="atom-label-caps">${singular} · <code>.${clase}</code></p>
      <h1>${nombre}</h1>
      <p>${esc(desc)}</p>
      <p class="vitrina-datos">Archivos: ${archivos.map((a) => `<code>${a}</code>`).join(' · ') || '—'}${fuente ? ` · Ejemplo tomado de <code>${fuente}</code>` : ''}</p>
      <p class="vitrina-datos">Usado en: ${usadoEn.length ? usadoEn.map((a) => `<a href="/${a}">${a.replace('.html', '')}</a>`).join(', ') : '—'}</p>
      <p class="vitrina-datos"><a href="/src/vitrina.html">← Volver a la vitrina</a></p>
    </header>
    <div class="vitrina-muestra${nivel === 'templates' ? ' vitrina-muestra--plantilla' : ''}">
${muestra}
    </div>
  </body>
</html>
`;
    fs.writeFileSync(path.join(dir, `${nombre}.html`), html);
    indice[nivel].push({ nombre, clase, archivos, usos: usadoEn.length, desc });
    hechas++;
  }
}

// ------------------------------------------------------------------ índice
const secciones = Object.entries(NIVELES)
  .map(([nivel, [, , plural]]) => {
    const filas = indice[nivel]
      .map(
        (c) => `          <tr>
            <td><a href="/src/${nivel}/${c.nombre}/${c.nombre}.html"><strong>${c.nombre}</strong></a></td>
            <td class="mono">${c.archivos.map((a) => a.split('.').pop()).concat('html').join(' · ')}</td>
            <td class="organism-log-table-right mono">${c.usos}</td>
          </tr>`
      )
      .join('\n');
    return `      <section class="molecule-panel" aria-labelledby="titulo-${nivel}">
        <div class="molecule-panel-head"><h2 id="titulo-${nivel}">${plural} · src/${nivel}/ (${indice[nivel].length})</h2></div>
        <div class="molecule-panel-body">
          <table class="organism-log-table">
            <thead><tr><th scope="col">Componente</th><th scope="col">Archivos</th><th scope="col" class="organism-log-table-right">Páginas que lo usan</th></tr></thead>
            <tbody>
${filas}
            </tbody>
          </table>
        </div>
      </section>`;
  })
  .join('\n\n');
fs.writeFileSync(
  path.join(SRC, 'vitrina.html'),
  `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>PARKO · Vitrina de componentes</title>
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
    />
    <link rel="stylesheet" href="/assets/css/estilos.css" />
    <link rel="stylesheet" href="/assets/css/vitrina.css" />
  </head>
  <body class="vitrina">
    <header class="vitrina-cabecera">
      <p class="atom-label-caps">PARKO · Atomic Design</p>
      <h1>Vitrina de componentes</h1>
      <p>Cada componente vive en <code>src/&lt;nivel&gt;/&lt;nombre&gt;/</code> con su HTML (esta vitrina, con un ejemplo real de
        las páginas), su CSS y, si tiene comportamiento, su JS. Los niveles solo usan niveles inferiores; las páginas
        (<code>src/pages/</code>) componen una plantilla con organismos y son las únicas que llaman a los servicios.</p>
    </header>
    <div class="template-app-layout-stack">
${secciones}
    </div>
  </body>
</html>
`
);
console.log(`vitrinas: ${hechas}`);
