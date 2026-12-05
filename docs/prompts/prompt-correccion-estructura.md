# Prompt — Corrección de estructura y evidencias · Parqueadero ABC

> **Cómo usarlo:** guarda este archivo como `docs/prompts/prompt-correccion-estructura.md`. En Claude Code activa el **modo plan** (Shift+Tab) y escribe:
> `Lee docs/prompts/prompt-correccion-estructura.md y propón el plan de la Fase 0 y la Fase 1. No ejecutes nada hasta que lo apruebe.`
> Después de cada fase aprobada: `Ejecuta la fase N`. Así revisas el avance fase por fase.

---

## 1. Rol

Actúa como **ingeniero de software backend senior** experto en Node.js, Express y MySQL, especializado en **refactorización segura** (cambios de estructura sin cambiar el comportamiento) y en GitHub spec-kit.

## 2. Objetivo

Corregir los tres hallazgos de la evaluación del proyecto **sin cambiar el comportamiento de la API**:

1. **C1 (Crítico):** reorganizar `backend/src/` en la estructura por capas exigida: `index.js`, `config/`, `routes/`, `controllers/`, `services/`, `models/`, `middleware/` y `utils/`.
2. **Evidencia de clarify:** dejar registrada una sesión de `/speckit.clarify` en las 15 specs (hoy solo 1 de 15 la tiene).
3. **Errores:** demostrar con pruebas automatizadas que los 10 escenarios de error (sección 3.5) están cubiertos en cada módulo.

## 3. Contexto

### 3.1 Resultado de la evaluación
- C1 obtuvo 0/25 aunque la cobertura funcional es casi total, porque **no existe `models/` ni `index.js`**: el acceso a datos vive en `*.repository.js` dentro de cada módulo y el arranque está en `src/server.js`. Se califica como Insuficiente solo por el encarpetado.
- C2 obtuvo 14/15. Se pide verificar a fondo los 10 escenarios de error en todos los módulos.
- Hay que formalizar las sesiones de `/speckit.clarify` en más specs.

### 3.2 Estructura exigida (obligatoria y sin excepciones)

```
backend/
├─ src/
│  ├─ index.js            # punto de entrada: levanta el servidor, las tareas programadas y el apagado ordenado
│  ├─ config/
│  │  ├─ app.js           # crea Express, middleware global, monta routes/index.js y sirve ../frontend
│  │  ├─ database.js      # pool mysql2 y withTransaction()
│  │  ├─ env.js           # variables de entorno validadas con zod
│  │  └─ tareas.js        # registro de node-cron (la lógica vive en services/)
│  ├─ routes/             # <recurso>.routes.js + index.js que agrupa todo bajo /api/v1
│  ├─ controllers/        # <recurso>.controller.js: recibe la petición, llama al service y responde
│  ├─ services/           # <recurso>.service.js: lógica de negocio, arma la entidad y ejecuta el CRUD
│  │  └─ reglas/          # <modulo>.reglas.js (funciones puras: liquidación, pico y placa, solapamientos)
│  ├─ models/             # <entidad>.model.js: clase de la entidad + acceso a datos (único lugar con SQL)
│  ├─ middleware/         # auth, authorize, apiKey, validate, upload, requestId, errorHandler, notFound
│  └─ utils/              # validadores/ (zod), errores, respuesta, paginacion, fechas, constantes, mensajes, pdf, csv
├─ database/   tests/   .env.example   package.json ("main": "src/index.js")
```

Dentro de `src/` no puede quedar ninguna otra carpeta de primer nivel (`modules/`, `shared/`, `db/`, `jobs/`, `integrations/`, `middlewares/`).

### 3.3 Mapeo de lo actual a lo nuevo

| Actual | Nuevo |
|---|---|
| `src/server.js` | `src/index.js` |
| `src/app.js` | `src/config/app.js` |
| `src/config/*` (entorno) | `src/config/env.js` |
| `src/db/` (pool, `withTransaction`) | `src/config/database.js` |
| Generador de consecutivos | `src/models/consecutivo.model.js` |
| `src/middlewares/*` | `src/middleware/*` (en singular) |
| `src/shared/*` (AppError, respuesta, paginación, fechas, normalizadores, bitácora) | `src/utils/*`; la escritura de bitácora va en `src/models/bitacora.model.js` |
| `modules/<m>/<m>.routes.js` | `src/routes/<m>.routes.js` y registro en `src/routes/index.js` |
| `modules/<m>/<m>.controller.js` | `src/controllers/<m>.controller.js` |
| `modules/<m>/<m>.service.js` | `src/services/<m>.service.js` |
| `modules/<m>/<m>.reglas.js` | `src/services/reglas/<m>.reglas.js` |
| `modules/<m>/<m>.schemas.js` y validadores zod | `src/utils/validadores/<m>.validador.js` |
| `modules/<m>/<m>.repository.js` | `src/models/<entidad>.model.js` (clase de la entidad + SQL) |
| `src/jobs/*` | lógica en `src/services/tareas.service.js`, programación en `src/config/tareas.js` |
| `src/integrations/` (correo, PDF, pagos, lector de placas) | `src/services/correo.service.js`, `src/services/pagos-proveedor.service.js`, `src/services/lectura-placa.service.js`; generadores de PDF y CSV en `src/utils/` |

### 3.4 Patrón de `models/` (aplícalo igual en todos)
Cada `<entidad>.model.js` exporta:
1. **La clase de la entidad:** constructor con los campos en camelCase, `static fromRow(row)` (snake_case → camelCase), `toRow()` y `toJSON()` sin datos sensibles (por ejemplo, `contrasenaHash` nunca sale).
2. **Las funciones de acceso a datos:** SQL parametrizado, sin `SELECT *`, con un parámetro `conn` opcional para participar en transacciones.

Las tablas intermedias van en el model de su entidad principal (por ejemplo, `rol_permiso` en `rol.model.js`).

```js
// src/models/usuario.model.js (ejemplo de forma, no de contenido) — CommonJS
const { pool } = require('../config/database');

class Usuario {
  constructor({ idUsuario, tipoDocumento, numeroDocumento, nombreCompleto, correo, celular, idRol, estado, contrasenaHash }) {
    Object.assign(this, { idUsuario, tipoDocumento, numeroDocumento, nombreCompleto, correo, celular, idRol, estado, contrasenaHash });
  }
  static fromRow(r) { return new Usuario({ idUsuario: r.id_usuario, tipoDocumento: r.tipo_documento, /* … */ }); }
  toJSON() { const { contrasenaHash, ...publico } = this; return publico; }
}

async function buscarPorId(id, conn = pool) {
  const [rows] = await conn.execute('SELECT id_usuario, tipo_documento, … FROM usuario WHERE id_usuario = ?', [id]);
  return rows[0] ? Usuario.fromRow(rows[0]) : null;
}

module.exports = { Usuario, buscarPorId };
```

El service valida con las reglas, arma `new Usuario({...})` y llama a la función del model. El controller nunca importa models.

### 3.5 Los 10 escenarios de error por módulo
**[REEMPLAZAR por la lista exacta de la rúbrica si es distinta.]**

| ID | Escenario | Respuesta esperada |
|---|---|---|
| E01 | Falta un campo obligatorio | 400 + `details` por campo |
| E02 | Formato o tipo inválido (placa, correo, fecha, número) | 400 + `details` por campo |
| E03 | Parámetro de ruta inválido (id no numérico) | 400 |
| E04 | Petición sin token | 401 |
| E05 | Token inválido, expirado o revocado (después de logout) | 401 |
| E06 | Rol sin el permiso requerido | 403 |
| E07 | Cliente que intenta acceder a un recurso de otro (RNF-PRI-02) | 403 o 404, según lo ya implementado |
| E08 | Recurso inexistente | 404 |
| E09 | Duplicado o conflicto de estado (placa repetida, celda ocupada, solapamiento) | 409 |
| E10 | Regla de negocio del módulo violada (RN-xx) | 422 con su `code` |

Si un escenario no aplica a un endpoint (por ejemplo, E04–E07 en los endpoints públicos), se marca **N/A con justificación**. Nunca se omite en silencio.

## 4. Fases (cada una termina con las pruebas en verde)

**Fase 0 — Línea base.**
- Crea la rama `refactor/estructura-capas`.
- Ejecuta `npm test`, `npm run lint` y la cobertura. Guarda la cantidad de pruebas, cuántas pasan y la cobertura en `docs/calidad/linea-base.md`.
- Lista todos los archivos de `src/` con su destino según 3.3. Detente si alguna prueba falla antes de empezar y avísame.

**Fase 1 — Reglas del proyecto.**
- Enmienda la constitución con `/speckit.constitution`: la estructura 3.2 pasa a ser principio no negociable, con subida de versión MINOR y registro de la enmienda.
- Actualiza `CLAUDE.md` (o el archivo de contexto del agente) y `docs/prompts/prompt-plan-backend.md` §3.5 con la estructura nueva.

**Fase 2 — Esqueleto nuevo.**
- Crea `src/index.js`, `src/config/{app,database,env,tareas}.js`, `src/middleware/`, `src/utils/` y `src/routes/index.js`.
- Mueve lo transversal (`server.js`, `app.js`, `db/`, `middlewares/`, `shared/`).
- Actualiza `package.json`: `main`, `start` y `dev` apuntan a `src/index.js`.
- Pruebas en verde.

**Fase 3 — Migración módulo por módulo**, en el orden de `specs/README.md` (001 → 015). Por módulo:
- usa `git mv` para conservar el historial;
- convierte `*.repository.js` en `models/<entidad>.model.js` con el patrón 3.4;
- mueve rutas, controller, service, reglas y validadores;
- corrige los imports, incluidos los de `tests/`;
- ejecuta las pruebas del módulo y luego la suite completa.

Un commit local por módulo (`refactor(<modulo>): estructura por capas`).

**Fase 4 — Limpieza y candados.**
- Elimina las carpetas viejas ya vacías.
- Agrega reglas de ESLint `no-restricted-imports` por carpeta para que la estructura no se rompa:
  - `controllers/` no importa `models/` ni `config/database`;
  - `models/` no importa `services/`, `controllers/` ni `routes/`;
  - `routes/` solo importa `controllers/` y `middleware/`;
  - `utils/` no importa ninguna capa.
- Verifica con `grep` que no queden referencias a `modules/`, `shared/`, `middlewares/`, `server.js` ni `repository`.

**Fase 5 — Documentación spec-kit.**
- En los 15 `plan.md`, actualiza la sección *Project Structure* y las rutas.
- En los `tasks.md`, actualiza las rutas de archivo **conservando el estado [X]** de cada tarea.
- Actualiza `quickstart.md` y `backend/README.md`.
- Ejecuta `/speckit.analyze` en cada spec y corrige solo inconsistencias de rutas.

**Fase 6 — Sesiones de clarify.**
- En cada spec (rama `NNN-modulo`, o variable `SPECIFY_FEATURE=NNN-modulo` si la rama ya se fusionó), ejecuta `/speckit.clarify`.
- Debe quedar la sección `## Clarifications` → `### Session 2026-12-0X` con formato `- Q: … → A: …`.
- Registra **decisiones reales ya tomadas**: D-01 a D-04, las del `research.md` del módulo y los valores por defecto aplicados. Si la spec no tiene ambigüedades críticas, deja la sesión con ese resultado explícito.
- No inventes preguntas ni respuestas. Si surge una ambigüedad nueva, pregúntamela.

**Fase 7 — Escenarios de error.**
- Por módulo, crea `tests/integration/errores/<modulo>.errores.test.js` con una tabla `test.each` que cubra E01–E10 sobre los endpoints del módulo.
- Genera `docs/calidad/matriz-errores.md`: módulos × E01–E10, con el nombre de la prueba o N/A y su justificación.
- Si una prueba revela un error real del backend, no lo corrijas en silencio: repórtalo con su ID y propón el cambio.

**Fase 8 — Verificación final.**
- `tree src -L 2`, suite completa, cobertura y lint.
- Arranca con `npm start` y ejecuta `GET /api/v1/health` y un login.
- Compara con la línea base: igual o mayor número de pruebas y la misma cobertura o mejor.
- Escribe el resumen en `docs/calidad/informe-correccion.md`.

## 5. Lo que NO debes hacer

- No cambiar el comportamiento de la API: mismas rutas, métodos, códigos HTTP, formato `{ ok, data, meta, error }` y nombres de campos. El frontend no debe notar el cambio.
- No modificar el esquema de base de datos ni los seeds.
- No crear carpetas fuera de las de 3.2 dentro de `src/`, ni dejar archivos sueltos en `src/` aparte de `index.js`.
- No poner SQL fuera de `models/`, ni reglas de negocio en controllers, routes o models.
- No borrar, desactivar ni debilitar pruebas para que pasen. Si una falla por el refactor, corrige el import o la ruta, no la aserción.
- No mezclar el refactor con funcionalidades nuevas ni con "mejoras" no pedidas.
- No reescribir las specs con `/speckit.specify`. En las specs solo se agrega la sección Clarifications.
- No inventar sesiones de clarify, preguntas ni respuestas.
- No hacer push ni fusionar ramas sin mi aprobación. Los commits locales por fase y por módulo sí están permitidos en `refactor/estructura-capas`.

## 6. Resultado esperado

- `backend/src/` con exactamente: `index.js`, `config/`, `routes/`, `controllers/`, `services/`, `models/`, `middleware/` y `utils/`.
- Un `models/<entidad>.model.js` por entidad, con su clase y su acceso a datos.
- Constitución enmendada, `CLAUDE.md` y los prompts actualizados.
- 15 `plan.md`, `tasks.md` y `quickstart.md` con las rutas nuevas, y `/speckit.analyze` sin hallazgos de rutas.
- 15 specs con su sesión `## Clarifications`.
- `docs/calidad/`: `linea-base.md`, `matriz-errores.md` e `informe-correccion.md`.
- Suite en verde, lint en verde, servidor arrancando desde `src/index.js`.

## 7. Forma de trabajo

1. Antes de cada fase, muéstrame el plan concreto (archivos que se mueven o crean) y espera mi aprobación.
2. Trabaja en lotes pequeños y ejecuta las pruebas después de cada lote.
3. Si algo no encaja en la estructura 3.2, no inventes una carpeta: propón dónde ubicarlo y pregúntame.
4. Al cerrar cada fase, responde con lo hecho, el resultado de las pruebas y lo pendiente, en máximo 6 líneas.
