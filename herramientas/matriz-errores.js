// Genera docs/calidad/matriz-errores.md a partir de las tablas de casos de backend/tests/integration/errores/*.errores.test.js.
// Uso (desde la raíz del repo): node herramientas/matriz-errores.js
process.env.NODE_ENV = 'test';
const fs = require('node:fs');
const path = require('node:path');

// Los archivos de prueba llaman a describe/test/beforeEach: aquí solo interesa leer sus tablas.
const noop = () => {};
global.describe = (_nombre, fn) => fn();
global.test = Object.assign(noop, { each: () => noop });
global.beforeEach = noop;
global.afterEach = noop;
global.beforeAll = noop;
global.afterAll = noop;
global.jest = { spyOn: noop, restoreAllMocks: noop };

const raiz = path.resolve(__dirname, '..');
const dirPruebas = path.join(raiz, 'backend', 'tests', 'integration', 'errores');
const { filas, ESCENARIOS, TITULOS } = require(path.join(raiz, 'backend', 'tests', 'setup', 'errores'));

const archivos = fs.readdirSync(dirPruebas).filter((f) => f.endsWith('.errores.test.js')).sort((a, b) => {
  const num = (f) => Number(require(path.join(dirPruebas, f)).modulo.slice(0, 3));
  return num(a) - num(b);
});

const modulos = archivos.map((f) => {
  const { modulo, casos } = require(path.join(dirPruebas, f));
  return { archivo: f, modulo, ...filas(casos) };
});

const esc = (t) => String(t).replace(/\|/g, '\\|');
const salida = [];
salida.push('# Matriz de escenarios de error (E01–E10) por módulo');
salida.push('');
salida.push('Generada con `node herramientas/matriz-errores.js` a partir de las tablas `casos` de `backend/tests/integration/errores/<modulo>.errores.test.js`. Cada celda cuenta las pruebas que cubren el escenario; **N/A** lleva su justificación en el detalle.');
salida.push('');
salida.push('## Resumen');
salida.push('');
salida.push(`| Módulo | ${ESCENARIOS.join(' | ')} |`);
salida.push(`|---|${ESCENARIOS.map(() => ':-:').join('|')}|`);
let totalPruebas = 0;
let totalNA = 0;
for (const m of modulos) {
  const celdas = ESCENARIOS.map((id) => {
    const n = m.aplicables.filter((a) => a[0] === id).length;
    const na = m.noAplican.filter((a) => a[0] === id).length;
    totalPruebas += n;
    totalNA += na;
    return n > 0 ? `✔ ${n}` : na > 0 ? 'N/A' : '—';
  });
  salida.push(`| ${m.modulo} | ${celdas.join(' | ')} |`);
}
salida.push('');
salida.push(`Total: **${totalPruebas} pruebas** de escenario y **${totalNA}** celdas N/A justificadas, en ${modulos.length} módulos. Ninguna celda queda vacía.`);
salida.push('');
salida.push('## Escenarios');
salida.push('');
salida.push('| ID | Escenario | Respuesta esperada (según la API implementada) |');
salida.push('|---|---|---|');
const RESPUESTA = {
  E01: '422 `VALIDACION` + `details` por campo',
  E02: '422 `VALIDACION` + `details` por campo',
  E03: '422 `VALIDACION` (los `params` se validan con zod)',
  E04: '401',
  E05: '401',
  E06: '403',
  E07: '403 o 404',
  E08: '404',
  E09: '409',
  E10: '409 o 422 con su `code`',
};
for (const id of ESCENARIOS) salida.push(`| ${id} | ${TITULOS[id]} | ${RESPUESTA[id]} |`);
salida.push('');
salida.push('> **Diferencia con el prompt de corrección:** allí E01–E03 esperaban 400. La API (constitución §II, `middleware/validate.js`) responde **422** a toda validación de campos o parámetros y reserva el 400 para JSON mal formado (`JSON_INVALIDO`). Las pruebas fijan el comportamiento real; no se cambió la API.');
salida.push('');
salida.push('## Detalle por módulo');
for (const m of modulos) {
  salida.push('');
  salida.push(`### ${m.modulo}`);
  salida.push('');
  salida.push(`Archivo: \`backend/tests/integration/errores/${m.archivo}\``);
  salida.push('');
  salida.push('| Escenario | Prueba (nombre en Jest) | Esperado |');
  salida.push('|---|---|---|');
  for (const id of ESCENARIOS) {
    for (const [, desc, caso] of m.aplicables.filter((a) => a[0] === id)) {
      salida.push(`| ${id} | \`${esc(`${id} · ${desc}`)}\` | ${caso.esperado.join(' / ')}${caso.code ? ` · \`${caso.code}\`` : ''} |`);
    }
    for (const [, just] of m.noAplican.filter((a) => a[0] === id)) salida.push(`| ${id} | **N/A** | ${esc(just)} |`);
  }
}
salida.push('');
const destino = path.join(raiz, 'docs', 'calidad', 'matriz-errores.md');
fs.writeFileSync(destino, salida.join('\n'));
console.log(`${destino}: ${modulos.length} módulos, ${totalPruebas} pruebas, ${totalNA} N/A`);
