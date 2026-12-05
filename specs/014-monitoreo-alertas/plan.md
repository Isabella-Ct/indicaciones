# Plan de implementación: Monitoreo, placas y alertas

**Rama**: `014-monitoreo-alertas` | **Fecha**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Entrada**: especificación de `specs/014-monitoreo-alertas/spec.md`

## Resumen

Monitoreo (HU-59 a HU-62; RF-MON-01 a RF-MON-08; RN-29). Abarca los endpoints de B.1 §4.14, el servicio interno de notificaciones y los procesos de cada minuto:
- **Lecturas de placa:** se reciben con la clave de integración; una lectura dudosa exige confirmación y la que se usa en un movimiento queda confirmada.
- **Alertas para el Administrador:** se generan los tipos que faltaban (pico y placa, ocupación alta, permanencia larga y lectura dudosa); bandeja con enlaces y marca de leída.
- **Notificaciones al cliente:** reservas, membresía a 5 días y facturas, con reintento del correo (3 intentos).
- **Mis notificaciones:** bandeja de cada usuario.

En el frontend: campanas en el encabezado, páginas Alertas y Notificaciones y la lectura precargada en Movimientos. Sin cambios de esquema. Decisiones en [research.md](research.md).

## Contexto técnico

**Lenguaje/Versión**: JavaScript (ES2022) en CommonJS sobre Node.js 20 LTS

**Dependencias principales**: las existentes; sin dependencias nuevas (`crypto.timingSafeEqual` de Node para la clave).

**Almacenamiento**: MySQL 8: `lectura_placa`, `alerta`, `notificacion`, `movimiento`, `celda`, `membresia`, `factura`, más `bitacora`.

**Pruebas**: Jest + Supertest (`tests/integration/{lecturas,alertas,notificaciones}.test.js`, `tests/unit/{alertas,notificaciones}.reglas.test.js`) con el reloj fijado y el correo en memoria; Postman/Newman (`casos/014-monitoreo-alertas.js`).

**Plataforma objetivo / Tipo de proyecto**: los mismos.

**Metas de rendimiento**: SC-001 (lectura en pantalla en < 5 s: consulta cada 5 s); la entrada sigue en ≤ 2 s p95 (la ocupación se calcula después del commit).

**Restricciones**: RN-29 (umbral 85 %), alertas sin duplicados, notificaciones sin pérdidas (3 intentos), hora de Bogotá.

**Escala/Alcance**: cientos de alertas y notificaciones por mes.

## Verificación de la constitución (Constitution Check)

*COMPUERTA: pasa antes de la fase 0 y se vuelve a verificar después del diseño.*

| Principio | Cumplimiento en 014 | Estado |
|---|---|---|
| I. La especificación manda | 8 aclaraciones con su fuente; el descarte de lecturas marcado `[Propuesta]` | ✅ |
| II. Monolito por capas y REST | 3 módulos con capas; rutas de B.1; sobre `{ok}` | ✅ |
| III. Seguridad y privacidad | clave de integración con comparación segura; cada usuario solo ve sus notificaciones | ✅ |
| IV. Integridad de datos | la lectura se confirma en la transacción del movimiento; alertas sin duplicar; bitácora de fallos | ✅ |
| V. Frontend vanilla y accesible (Atomic Design) | organismo `campana` nuevo; la página `campanas.view.js` llama a la API (la plantilla no) | ✅ |
| VI. Pruebas | escenario → Jest + Postman (éxito y error por endpoint) | ✅ |
| VII. Simplicidad | sin tablas ni dependencias nuevas; los procesos usan el programador existente | ✅ |

**Re-evaluación después de la fase 1**: sin violaciones. **COMPUERTA: PASA.**

## Estructura del proyecto

```text
backend/
├── src/config/env.js · .env.example                 # CLAVE_INTEGRACION_PLACAS, LECTURA_UMBRAL_CONFIANZA
├── backend/src/middleware/apiKey.js                   # X-Clave-Integracion
├── backend/src/config/tareas.js y backend/src/services/tareas.service.js                        # permanencias y reintentos cada minuto; aviso de membresías diario
├── src/{routes,controllers,services,models,utils}/   # capas (constitución v1.1.0)
│   ├── routes/lecturas.routes.js · controllers/lecturas.controller.js · services/lecturas.service.js · models/lectura-placa.model.js · utils/validadores/lecturas.validador.js
│   ├── routes/alertas.routes.js · controllers/alertas.controller.js · services/alertas.service.js · models/alerta.model.js · utils/validadores/alertas.validador.js · services/reglas/alertas.reglas.js
│   ├── routes/notificaciones.routes.js · controllers/notificaciones.controller.js · services/notificaciones.service.js · models/notificacion.model.js · utils/validadores/notificaciones.validador.js · services/reglas/notificaciones.reglas.js
│   ├── movimientos/     entrada y salida con lectura; alertas de pico y placa y ocupación
│   ├── reservas/        avisos con notificaciones.service
│   ├── membresias/      avisarVencimientos; emitir la factura al suscribir y renovar
│   └── facturas/        emitir crea la notificación «factura»
├── docs/postman/casos/014-monitoreo-alertas.js
└── tests/{unit/{alertas,notificaciones}.reglas.test.js, integration/{lecturas,alertas,notificaciones}.test.js}

frontend/
├── alertas.html · notificaciones.html (+ campanas en el encabezado de todas las páginas)
└── js/
    ├── services/{lecturas, alertas, notificaciones}.service.js
    ├── views/{campanas, alertas, notificaciones}.view.js · movimientos.view.js (lectura precargada)
    └── components/organismos/campana.js
herramientas/armar-paginas.js (campanas) · paginas-014.js
```

## Fases

| Fase | Contenido |
|---|---|
| 1 · Preparación | parámetros y middleware de integración; nota en `CAMBIOS.md` |
| 2 · Fundacional | reglas puras; `alertas.service.crear` y `notificaciones.service` (crear, enviar, reintentar); reservas migradas |
| 3 · US2 (P1) HU-60 | generadores de alertas; GET /alertas, PATCH /alertas/:id/lectura |
| 4 · US3 (P2) HU-61 | aviso de membresía, factura emitida, reintentos |
| 5 · US1 (P3) HU-59 | lecturas y su uso en entrada y salida |
| 6 · US4 (P3) HU-62 | GET /usuarios/me/notificaciones, PATCH /notificaciones/:id/lectura |
| 7 · Interfaz | campanas, páginas, lectura en Movimientos, menú |
| 8 · Pulido | Postman 014, README, revisión de que todo esté en español |

## Matriz de trazabilidad

| HU | RF | RN | Endpoint | Servicio | Pruebas |
|---|---|---|---|---|---|
| HU-59 | RF-MON-01..03 | RN-29 | POST/GET /lecturas-placa · PATCH /:id/descarte · (POST /movimientos, salida) | `lecturasService.*` | `HU-59 E1–E3` |
| HU-60 | RF-MON-04, 05 | — | GET /alertas · PATCH /alertas/:id/lectura | `alertasService.*` | `HU-60 E1–E3` |
| HU-61 | RF-MON-06, 07 | — | (servicio interno) | `notificacionesService.crear/enviar/reintentar`, `membresias.avisarVencimientos` | `HU-61 E1–E4` |
| HU-62 | RF-MON-08 | — | GET /usuarios/me/notificaciones · PATCH /notificaciones/:id/lectura | `mias`, `marcarLeida` | `HU-62 E1–E2` |

## Cumplimiento de RNF

| RNF | Cómo | Dónde |
|---|---|---|
| RNF-SEG-03 | clave de integración con comparación en tiempo constante | `middleware/apiKey.js` |
| RNF-SEG-04 | `authorize('lecturas.*' / 'alertas.*' / 'notificaciones.*')` | rutas |
| RNF-SEG-07 | bitácora del descarte y de los fallos de correo | `lecturas.service`, `notificaciones.service` |
| RNF-CAL-03 | Postman 014 | `casos/014-monitoreo-alertas.js` |

## Permisos del módulo

| Código | Operaciones | Roles en el seed |
|---|---|---|
| `lecturas.ver` | GET /lecturas-placa, descarte | Administrador, Operador |
| `alertas.ver` / `alertas.editar` | bandeja y marcar leída | Administrador |
| `notificaciones.ver` / `notificaciones.editar` | mis notificaciones y marcar leída | todos |

## Riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| Alertas repetidas | referencia por registro y búsqueda de la existente (sin leer o cualquiera, según el tipo) |
| Correo caído | notificación guardada en la transacción; envío después del commit; reintentos con tope de 3 |
| Avisos de membresía repetidos al reiniciar | se busca el aviso del mismo día antes de crearlo |
| Un `npm run dev` con `--watch` y otro servidor a la vez | Newman contra un solo servidor (nota de la spec 013) |

## Seguimiento de complejidad (Complexity Tracking)

Sin violaciones ni dependencias nuevas.
