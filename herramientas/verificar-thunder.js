// Herramienta de desarrollo: ejecuta en Node la colección de Thunder Client (backend/docs/thunder/) contra la API,
// con las mismas reglas de prueba que usa Thunder (res-code, json-query, res-time, set-env-var). Sirve para comprobar
// que la colección está bien antes de importarla; la prueba oficial se corre en Thunder Client (VS Code).
// Uso (servidor corriendo y BD sembrada): node herramientas/verificar-thunder.js
const fs = require('node:fs');
const path = require('node:path');

const CARPETA = path.join(__dirname, '..', 'backend', 'docs', 'thunder');
const coleccion = JSON.parse(fs.readFileSync(path.join(CARPETA, 'thunder-collection_PARKO-Tarifas.json'), 'utf8'));
const entorno = JSON.parse(fs.readFileSync(path.join(CARPETA, 'thunder-environment_PARKO-local.json'), 'utf8'));
const variables = Object.fromEntries(entorno.variables.map((v) => [v.name, v.value]));
const sustituir = (texto) => String(texto ?? '').replace(/\{\{(\w+)\}\}/g, (_, n) => variables[n] ?? '');

// json.a.b[0].c → valor
const consultar = (json, ruta) =>
  ruta
    .replace(/^json\.?/, '')
    .split(/[.[\]]/)
    .filter(Boolean)
    .reduce((v, k) => (v == null ? undefined : v[k]), json);

function evaluarPrueba(t, res) {
  switch (t.type) {
    case 'res-code':
      return String(res.status) === t.value;
    case 'res-time':
      return t.action === '<' ? res.ms < Number(t.value) : true;
    case 'json-query': {
      const v = consultar(res.json, t.custom);
      if (t.action === 'equal') return String(v) === t.value;
      if (t.action === 'istype') return t.value === 'array' ? Array.isArray(v) : typeof v === t.value;
      if (t.action === 'count') return Array.isArray(v) && v.length === Number(t.value);
      return false;
    }
    case 'set-env-var':
      variables[t.value.replace(/[{}]/g, '')] = consultar(res.json, t.custom);
      return true;
    default:
      return false;
  }
}

async function main() {
  let fallas = 0;
  for (const r of [...coleccion.requests].sort((a, b) => a.sortNum - b.sortNum)) {
    const cabeceras = { 'Content-Type': 'application/json' };
    if (r.auth?.type === 'bearer') cabeceras.Authorization = `Bearer ${sustituir(r.auth.bearer)}`;
    const inicio = Date.now();
    const respuesta = await fetch(sustituir(r.url), { method: r.method, headers: cabeceras, body: r.body ? sustituir(r.body.raw) : undefined });
    const res = { status: respuesta.status, ms: Date.now() - inicio, json: await respuesta.json().catch(() => null) };
    const resultados = r.tests.map((t) => ({ t, ok: evaluarPrueba(t, res) }));
    const ok = resultados.every((x) => x.ok);
    if (!ok) fallas++;
    console.log(`${ok ? 'OK   ' : 'FALLA'} ${r.name} → ${res.status} (${resultados.filter((x) => x.ok).length}/${resultados.length} pruebas)`);
    for (const x of resultados.filter((y) => !y.ok)) console.log(`        ✗ ${x.t.type} ${x.t.custom} ${x.t.action} ${x.t.value}`);
  }
  console.log(fallas ? `FALLAS ${fallas}` : 'TODO_OK');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
