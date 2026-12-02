// Arnés de los 10 escenarios de error (E01–E10) por módulo. Cada archivo tests/integration/errores/<modulo>.errores.test.js
// declara una tabla `casos` y llama a registrar(); el arnés genera un test.each por escenario.
//
//   E01 falta un campo obligatorio        → 422 + details por campo
//   E02 formato o tipo inválido           → 422 + details por campo
//   E03 parámetro de ruta inválido        → 422 (la API valida params con zod)
//   E04 sin token                         → 401
//   E05 token inválido, expirado o revocado (tras logout) → 401
//   E06 rol sin el permiso requerido      → 403
//   E07 Cliente sobre el recurso de otro  → 403 o 404
//   E08 recurso inexistente               → 404
//   E09 duplicado o conflicto de estado   → 409
//   E10 regla de negocio violada          → 409/422 con su code
//
// Un caso es { metodo, ruta, cuerpo?, quien, esperado: [status…], code?, detalles?, nota? } o { na: 'justificación' }.
// `ruta` y `cuerpo` pueden ser funciones (async) para preparar datos. `quien`: 'admin' | 'operador' | 'supervisor' |
// 'cliente' | 'sin-token' | 'token-invalido' | 'token-revocado:<rol>'.
const { app, request, sesionDe, tokenDe, auth } = require('./helpers');

const ESCENARIOS = ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07', 'E08', 'E09', 'E10'];
const TITULOS = {
  E01: 'falta un campo obligatorio',
  E02: 'formato o tipo inválido',
  E03: 'parámetro de ruta inválido',
  E04: 'petición sin token',
  E05: 'token inválido o revocado',
  E06: 'rol sin el permiso requerido',
  E07: 'Cliente sobre el recurso de otro',
  E08: 'recurso inexistente',
  E09: 'duplicado o conflicto de estado',
  E10: 'regla de negocio violada',
};

const cacheTokens = {};
async function token(quien) {
  if (quien === 'sin-token') return null;
  if (quien === 'token-invalido') return 'abc.def.ghi';
  if (quien.startsWith('token-revocado:')) {
    const sesion = await sesionDe(quien.split(':')[1]);
    const res = await request(app).post('/api/v1/auth/logout').set(auth(sesion.token));
    if (res.status !== 204 && res.status !== 200) throw new Error(`logout falló: ${res.status}`);
    return sesion.token;
  }
  if (!cacheTokens[quien]) cacheTokens[quien] = await tokenDe(quien);
  return cacheTokens[quien];
}

/** Ejecuta un caso y devuelve la respuesta. */
async function ejecutar(caso) {
  const ruta = typeof caso.ruta === 'function' ? await caso.ruta() : caso.ruta;
  const cuerpo = typeof caso.cuerpo === 'function' ? await caso.cuerpo() : caso.cuerpo;
  const tk = await token(caso.quien);
  let peticion = request(app)[caso.metodo](`/api/v1${ruta}`);
  if (caso.encabezados) peticion = peticion.set(caso.encabezados);
  if (tk) peticion = peticion.set(auth(tk));
  if (cuerpo !== undefined) peticion = peticion.send(cuerpo);
  return peticion;
}

/** Filas del test.each: [id, descripción, caso]. Un escenario puede traer un caso o una lista de casos. */
function filas(casos) {
  const aplicables = [];
  const noAplican = [];
  for (const id of ESCENARIOS) {
    const definidos = [].concat(casos[id] ?? []);
    if (definidos.length === 0) throw new Error(`Falta el escenario ${id}: márquelo con { na: 'justificación' }`);
    for (const c of definidos) {
      if (c.na) noAplican.push([id, c.na]);
      else aplicables.push([id, `${c.metodo.toUpperCase()} ${typeof c.ruta === 'string' ? c.ruta : '(ruta dinámica)'} · ${c.quien}${c.nota ? ' · ' + c.nota : ''}`, c]);
    }
  }
  return { aplicables, noAplican };
}

function registrar(modulo, casos) {
  const { aplicables, noAplican } = filas(casos);
  describe(`Errores · ${modulo}`, () => {
    test.each(aplicables)('%s · %s', async (id, _desc, caso) => {
      const res = await ejecutar(caso);
      expect(caso.esperado).toContain(res.status);
      expect(res.body.ok).toBe(false);
      expect(typeof res.body.error.code).toBe('string');
      expect(res.body.error.code).toMatch(/^[A-Z0-9_]+$/);
      expect(typeof res.body.error.message).toBe('string');
      if (caso.code) expect(res.body.error.code).toBe(caso.code);
      if (caso.detalles) {
        expect(Array.isArray(res.body.error.details)).toBe(true);
        expect(res.body.error.details.length).toBeGreaterThan(0);
        for (const d of res.body.error.details) expect(typeof d.mensaje).toBe('string');
        if (caso.campo) expect(res.body.error.details.map((d) => d.campo)).toContain(caso.campo);
      }
      // Las respuestas de error nunca exponen trazas ni datos internos.
      expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js:\d+|node_modules|ER_[A-Z_]+/);
    });
    if (noAplican.length > 0) {
      test.each(noAplican)('%s · N/A con justificación', (_id, justificacion) => {
        expect(justificacion.length).toBeGreaterThanOrEqual(20);
      });
    }
  });
}

module.exports = { registrar, filas, ESCENARIOS, TITULOS, ejecutar };
