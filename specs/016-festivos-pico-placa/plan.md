# Plan de implementación: Festivos para el pico y placa (API externa Nager.Date)

**Rama**: `016-festivos-pico-placa` | **Fecha**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Entrada**: especificación de `specs/016-festivos-pico-placa/spec.md`

## Resumen

Consumo de la API externa Nager.Date para los festivos de Colombia (HU-67 a HU-69 `[Propuesta]`; TBD-03; RN-13):
- **Sincronización:** por año, a pedido y automática, con manejo de los fallos de la API (502, 503, 504).
- **Efecto:** el pico y placa no aplica en un festivo activo (entrada, aviso de hoy y reporte de restringidos).
- **Administración:** listado, días manuales y activar o desactivar.

En el frontend: Configuración › Pico y placa › Festivos y el aviso «Festivo» en las pantallas con el pico y placa de hoy. Esquema 2.3.0 (tabla `festivo`). Decisiones en [research.md](research.md).

## Contexto técnico

**Lenguaje/Versión**: JavaScript (ES2022) en CommonJS sobre Node.js 20 LTS (`fetch` y `AbortController` globales)

**Dependencias principales**: las existentes; sin dependencias nuevas.

**Almacenamiento**: MySQL 8: `festivo` (nueva) y `bitacora`; lee `restriccion_placa`.

**Pruebas**: Jest + Supertest (`tests/integration/festivos.test.js`, `tests/unit/festivos.reglas.test.js`) con `fetch` simulado y el reloj fijado; Postman/Newman (`casos/016-festivos-pico-placa.js`).

**Integración externa**: Nager.Date v3, pública y sin clave; espera máxima de 5 s; sin datos personales.

**Metas de rendimiento**: SC-001 (< 6 s por sincronización); la entrada sigue en ≤ 2 s p95 (una consulta por fecha con índice único).

**Restricciones**: RN-13 (pico y placa salvo festivos), hora de Bogotá, sin borrados.

**Escala/Alcance**: unas 20 fechas por año.

## Verificación de la constitución (Constitution Check)

*COMPUERTA: pasa antes de la fase 0 y se vuelve a verificar después del diseño.*

| Principio | Cumplimiento en 016 | Estado |
|---|---|---|
| I. La especificación manda | historias y endpoints marcados `[Propuesta]` (el SRS no los trae); fuentes citadas | ✅ |
| II. Monolito por capas y REST | 1 módulo con capas + `services/festivos-externos.service.js`; sobre `{ok}`; 502/503/504 para la API externa | ✅ |
| III. Seguridad y privacidad | permisos de pico y placa; no se envían datos del usuario a la API externa; la respuesta se valida antes de guardarla | ✅ |
| IV. Integridad de datos | la API se consulta fuera de la transacción y se guarda en una; los fallos no cambian nada; bitácora | ✅ |
| V. Frontend vanilla y accesible (Atomic Design) | página con componentes existentes; la molécula del aviso de hoy agrega el caso festivo | ✅ |
| VI. Pruebas | escenario → Jest (con la API simulada) + Postman | ✅ |
| VII. Simplicidad | `fetch` de Node en lugar de una librería HTTP | ✅ |

**Re-evaluación después de la fase 1**: sin violaciones. **COMPUERTA: PASA.**

## Estructura del proyecto

```text
backend/
├── database/{schema.sql, seed.sql, generar-seed.js, CAMBIOS.md, migrations/003_festivos.sql}   # 2.3.0
├── src/config/env.js · .env.example                    # NAGER_URL, NAGER_TIEMPO_ESPERA_MS
├── backend/src/services/festivos-externos.service.js                           # cliente de la API externa
├── backend/src/config/tareas.js y backend/src/services/tareas.service.js                           # asegurar el año en curso (y el siguiente en diciembre)
├── src/{routes,controllers,services,models,utils}/   # capas (constitución v1.1.0)
│   ├── routes/festivos.routes.js · controllers/festivos.controller.js · services/festivos.service.js · models/festivo.model.js · utils/validadores/festivos.validador.js · services/reglas/festivos.reglas.js
│   ├── restricciones/ restricciones.service.js (evaluar y hoy con festivos)
│   └── reportes/      reportes.service.js (restringidos en festivo)
├── docs/postman/casos/016-festivos-pico-placa.js
└── tests/{unit/festivos.reglas.test.js, integration/festivos.test.js}

frontend/
├── festivos.html
└── js/
    ├── services/festivos.service.js
    ├── views/festivos.view.js
    └── components/moleculas/aviso-pico-placa.js        # caso festivo
herramientas/paginas-016.js · partes-pico-placa.js
```

## Fases

| Fase | Contenido |
|---|---|
| 1 · Preparación | esquema 2.3.0, migración 003, semilla, parámetros; `CAMBIOS.md` |
| 2 · Fundacional | `festivos.reglas.js` (filtro y validación de la respuesta) + `services/festivos-externos.service.js` + pruebas |
| 3 · US1 (P1) HU-67 | POST /festivos/sincronizacion y `asegurarAnio` en el programador |
| 4 · US2 (P1) HU-68 | pico y placa con festivos (evaluar, hoy, restringidos) |
| 5 · US3 (P2) HU-69 | GET /festivos, POST /festivos, PATCH /festivos/:id/estado |
| 6 · Interfaz | página, aviso, menú |
| 7 · Pulido | Postman 016, README, revisión de que todo esté en español |

## Matriz de trazabilidad

| HU | Fuente | Endpoint | Servicio | Pruebas |
|---|---|---|---|---|
| HU-67 `[Propuesta]` | rúbrica, TBD-03 | POST /festivos/sincronizacion | `festivosService.sincronizar`, `asegurarAnio` | `HU-67 E1–E4` |
| HU-68 `[Propuesta]` | RN-13, TBD-03 | (POST /movimientos, GET /restricciones-placa/hoy, GET /reportes/restringidos) | `restricciones.evaluar/hoy` | `HU-68 E1–E3` |
| HU-69 `[Propuesta]` | TBD-03 | GET/POST /festivos · PATCH /:id/estado | `listar`, `crear`, `cambiarEstado` | `HU-69 E1–E3` |

## Cumplimiento de RNF

| RNF | Cómo | Dónde |
|---|---|---|
| RNF-SEG-04 | `authorize('restricciones.*')` | rutas |
| RNF-SEG-07 | bitácora de sincronizar, fallos, manuales y estado | `festivos.service` |
| RNF-SAF-02 | sin borrado: se desactiva | `festivos.service` |
| RNF-CAL-03 | Postman 016 | `casos/016-festivos-pico-placa.js` |

## Riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| La API externa no responde o cambia su formato | espera máxima de 5 s, validación de la respuesta, 502/503/504 y semilla de 2026–2027 |
| Las pruebas dependen de la red | `fetch` simulado en Jest |
| Un festivo nuevo cambia los resultados de pruebas anteriores | las pruebas de pico y placa usan fines de semana y días hábiles que no son festivos (30/11 y 5/10) |

## Seguimiento de complejidad (Complexity Tracking)

| Elemento | Por qué | Alternativa más simple descartada |
|---|---|---|
| Tabla `festivo` (esquema 2.3.0) | hay que guardar los festivos, su origen y su estado para que funcionen sin red y se puedan ajustar | consultar Nager.Date en cada entrada (dependería de la red en la caseta) |
