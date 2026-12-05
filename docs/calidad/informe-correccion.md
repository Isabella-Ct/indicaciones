# Informe de la corrección de estructura y evidencias

Rama `refactor/estructura-capas` (desde `develop`). Sin push ni fusión. La API no cambió: mismas rutas, métodos, códigos HTTP, sobre `{ ok, data, meta, error }` y nombres de campos; el esquema de BD y los seeds quedaron intactos.

## Resultado frente a la línea base

| Métrica | Línea base | Final |
|---|---|---|
| Suites | 51 (51 pasan) | **67** (67 pasan) |
| Pruebas | 477 (477 pasan) | **660** (660 pasan) |
| Lint | 0 errores | 0 errores (con los candados de capas activos) |
| Cobertura de services: sentencias / ramas / funciones / líneas | 96.71 / 86.25 / 99.25 / 99.40 % (`src/modules/**/*.service.js`) | 94.86 / 84.98 / 97.41 / 97.47 % (`src/services/**/*.service.js`) |
| `npm start` | `src/server.js` | `src/index.js`: `GET /api/v1/health` → 200, login → 200, frontend → 200 |

**Sobre la cobertura (no es una regresión de pruebas):** `src/services/**` ahora incluye cuatro archivos que antes no entraban en la métrica porque vivían en `integrations/`, `tareas/` o en un controller: `tareas.service.js` (0 %: solo corre con `NODE_ENV≠test`, lo dispara `config/tareas.js`), `correo.service.js` (82 %), `salud.service.js` (87.5 %) y `festivos-externos.service.js` (100 %). Ninguna prueba se quitó ni se debilitó; el umbral global de Jest (80/70/80/80) se cumple. Una cobertura del 100 % de la métrica original habría requerido pruebas nuevas de `tareas.service.js`, que quedan como mejora.

## Qué se hizo, por fase

| Fase | Resultado |
|---|---|
| 0 | Línea base y mapeo archivo por archivo en `linea-base.md`. |
| 1 | Constitución 1.0.0 → **1.1.0** (estructura de capas no negociable, CommonJS), `CLAUDE.md`, plantillas de spec-kit, `prompt-plan-backend.md` §3.4/§3.5 y el prompt de corrección con el ejemplo en CommonJS. |
| 2 | Esqueleto: `index.js`, `config/{app,database,env,tareas}.js`, `routes/index.js`, `middleware/`, `models/{bitacora,consecutivo,salud}`. |
| 3 | 24 módulos migrados con `git mv`: 31 `models/<entidad>.model.js` con su clase (`fromRow`, `toRow`, `toJSON`), `services/reglas/`, `utils/validadores/`. Commits por grupo de módulos. |
| 4 | `src/` solo contiene `index.js` y 7 carpetas; candados `no-restricted-syntax` en ESLint (verificados con casos negativos). Cero referencias a `modules/`, `shared/`, `middlewares/`, `server.js`. |
| 5 | Rutas actualizadas en 39 archivos de `specs/` (`plan`, `tasks`, `quickstart`, `research`, `data-model`, `frontend-integration`). Las 374 tareas `[X]` y las 3 `[ ]` se conservaron. Las 90 rutas `backend/src/...` citadas existen. |
| 6 | Ver «Clarify» abajo. |
| 7 | 16 archivos `tests/integration/errores/*.errores.test.js` y `matriz-errores.md` (171 pruebas, 12 N/A justificadas). |
| 8 | Esta verificación. |

## Hallazgos y desviaciones que debes revisar

1. **Clarify: la premisa del encargo no se cumplía.** Las **16** specs (no 15) ya tenían una sesión real de clarify, escrita en español (`## Aclaraciones` / `### Sesión` / `- P: … → R: …`, del 26 al 28 de noviembre, 104 preguntas). La evaluación probablemente buscó el encabezado en inglés. No se creó ninguna sesión nueva (habría sido falsear el registro): solo se normalizó el formato a `## Clarifications` / `### Session YYYY-MM-DD` / `- Q: … → A: …`, conservando contenido y fechas. Si prefieres una sesión nueva fechada hoy, hay que decidir qué ambigüedades reales se preguntan.
2. **E01–E03: 422, no 400.** El prompt esperaba 400; la API (constitución §II, `middleware/validate.js`) responde 422 a toda validación y reserva el 400 para JSON mal formado. Las pruebas fijan el comportamiento real. Los 10 escenarios usados son los de la tabla del prompt: **no recibí la lista exacta de la rúbrica**, así que conviene confirmarla.
3. **Excepción a los candados:** `utils/validadores/` y `models/` importan `services/reglas/` (funciones puras sin I/O: `normalizarPlaca`, `digitosATexto`, `pesos`…). Es inevitable porque los validadores van en `utils/` y las reglas en `services/reglas/`. El candado lo permite solo para esa subcarpeta; el resto de `services/` sigue prohibido.
4. **Clases de entidad:** cada model tiene su clase y los mapeadores existentes pasaron a `fromRow`, pero las funciones de acceso siguen devolviendo los mismos objetos que antes (ahora instancias con `toJSON`). Los services no arman `new Entidad({...})` antes de insertar: se mantuvo así para no cambiar el comportamiento. `reporte.model.js` es la única excepción sin clase (consultas agregadas, no es una entidad).
5. **No existe `requestId`** (el árbol 3.2 lo menciona): crearlo habría sido funcionalidad nueva. `config/tareas.js` conserva `setTimeout`/`setInterval` en vez de `node-cron` (no es dependencia y la constitución §VII lo excluye).
6. **`backend/README.md` no existe:** la estructura se documentó en el `README.md` de la raíz. `/speckit.analyze` no se ejecutó por spec: lo sustituí por una verificación automática de rutas (0 inexistentes).
7. **Pruebas frágiles preexistentes (no corregidas):** `reportes.test.js` falló una vez por una placa aleatoria duplicada (`EZB699`); los tests dependen del estado compartido de la BD de pruebas. El E10 de tarifas que escribí primero mutaba datos y lo reemplacé. `E09` de tarifas depende de que la tarifa seed siga vigente.
8. **Alcance de E07:** en varios módulos el 403 del Cliente proviene de que no tiene el permiso del módulo, no de una comprobación de propiedad; la propiedad real se prueba en usuarios, vehículos, membresías, reservas y facturas.
9. **Entorno:** `backend/.env.test` (no versionado) usa `root`/`LOGIN_LIMITE_IP=1000`. Corrí una prueba concurrente por error y dejé procesos de Jest huérfanos que bloquearon la BD; ya están terminados. El arranque de la Fase 8 usó `.env.test` porque no hay `backend/.env`.

## Cómo reproducir

```
cd backend
npm run test:cobertura   # 67 suites, 660 pruebas
npm run lint
node ../herramientas/matriz-errores.js   # regenera docs/calidad/matriz-errores.md
```
