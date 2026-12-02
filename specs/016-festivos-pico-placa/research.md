# Investigación — 016-festivos-pico-placa

**Fecha**: 2026-11-28 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Precedencia: rúbrica → constitución → SRS v2.0 → HU → spec → `CLAUDE.md`. El esquema 2.2.0 no tiene dónde guardar los festivos (el prompt del plan del backend lo marcó como punto pendiente: «festivos de pico y placa (TBD-03)»): **cambio de esquema 2.3.0** con la tabla `festivo` y la migración `003_festivos.sql`.

---

## R-01 · La API externa

- **Decisión**: Nager.Date v3, `GET {NAGER_URL}/PublicHolidays/{año}/CO`. Respuesta: arreglo de `{ date: 'AAAA-MM-DD', localName, name, countryCode, fixed, global, counties, launchYear, types: ['Public', …] }`. Se toman solo los de `global: true` y tipo `Public` (los nacionales). Pública, sin clave ni datos personales (no se envía nada del usuario).
- **Probado el 28/11/2026**: 19 festivos para 2026 y 19 para 2027, todos nacionales y `Public`.
- **Alternativas descartadas**: Calendarific y Google Calendar (piden clave); una lista fija en el código (no se actualiza).

## R-02 · Cliente HTTP (constitución §VII)

- **Decisión**: `backend/src/services/festivos-externos.service.js` con el `fetch` global de Node 20 y `AbortController` (`NAGER_TIEMPO_ESPERA_MS`, 5000). Errores tipificados (`AppError`):
  - tiempo agotado → 504 `FESTIVOS_TIEMPO_AGOTADO`;
  - sin red o HTTP 5xx → 503 `FESTIVOS_NO_DISPONIBLE`;
  - HTTP 4xx, no es JSON o no es un arreglo con fechas válidas → 502 `FESTIVOS_RESPUESTA_INVALIDA`.
- Las pruebas reemplazan `global.fetch` con `jest.spyOn`: no dependen de la red.
- **Alternativa descartada**: `axios` o `node-fetch` (dependencia nueva innecesaria en Node 20).

## R-03 · Esquema 2.3.0

- **Decisión**: tabla `festivo (id_festivo PK, fecha DATE UNIQUE, nombre VARCHAR(80), fuente ENUM('nager','manual'), estado ENUM('activo','inactivo'), created_at, updated_at)`. `schema.sql` + `migrations/003_festivos.sql` + `CAMBIOS.md`. Semilla: los 38 festivos de 2026 y 2027 (fuente `nager`).

## R-04 · Sincronización (HU-67)

- **Decisión**: `POST /festivos/sincronizacion { anio }` (`restricciones.crear`, 2000–2100). Primero se consulta Nager.Date (fuera de la transacción); con la respuesta válida, en una transacción: por cada festivo nacional, si la fecha no existe se inserta (`nager`, `activo`); si existe y es `nager`, se actualiza el nombre (el estado no cambia); si es `manual`, no se toca. Responde `{ anio, recibidos, agregados, actualizados, sinCambios }`; bitácora `sincronizar`. Si falla, bitácora `fallo_sincronizacion` y el error 502/503/504.
- **Automática**: `festivos.asegurarAnio(año)` sincroniza si el año no tiene festivos de Nager.Date; el programador la llama al iniciar y en el proceso diario para el año en curso y, desde el 1 de diciembre, para el siguiente. Si falla, solo queda el registro en la consola y en la bitácora.

## R-05 · Efecto en el pico y placa (HU-68)

- **Decisión**: `festivosRepositorio.activoEn(fecha)`; `restricciones.service.evaluar` devuelve `{ restringido: false, festivo }` si la fecha de Bogotá es un festivo activo; `hoy()` agrega `festivo: { fecha, nombre } | null` y el mensaje «Festivo: sin pico y placa (Navidad)»; el reporte de restringidos (spec 015) sale vacío con `resumen.festivo`.

## R-06 · Administración (HU-69)

- **Decisión**: `GET /festivos?anio&page&limit` (`restricciones.ver`, año en curso por defecto), `POST /festivos { fecha, nombre }` (manual; 409 `FESTIVO_DUPLICADO`), `PATCH /festivos/:id/estado { estado }` (`restricciones.cambiar_estado`). Sin borrado.

## R-07 · Pruebas

- **Decisión**: Jest con `fetch` simulado (respuesta válida, tiempo agotado con `AbortError`, sin red, HTTP 500, HTTP 404, JSON inválido) y el reloj fijado en el lunes festivo 12/10/2026 y el lunes hábil 5/10/2026. Postman: listado, manual, estado y la sincronización real contra Nager.Date (si la red no está disponible, el caso acepta 503/504 y lo informa).
