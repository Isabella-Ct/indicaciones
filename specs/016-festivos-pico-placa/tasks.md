# Tareas: Festivos para el pico y placa (API externa Nager.Date)

**Entrada**: documentos de diseño en `specs/016-festivos-pico-placa/` (spec, plan, research, data-model, contracts, quickstart, frontend-integration)

**Pruebas**: obligatorias (constitución §VI): cada escenario de HU-67..HU-69 tiene su prueba Jest (con la API externa simulada) y su caso Postman.

**Organización**: por historia de usuario; `[P]` = se puede hacer en paralelo (archivos distintos).

## Fase 1: Preparación

- [X] T001 Tabla `festivo` en `backend/database/schema.sql` (2.3.0), `migrations/003_festivos.sql`, semilla con los festivos de 2026 y 2027 en `generar-seed.js` + `seed.sql`, entrada en `CAMBIOS.md`; `NAGER_URL` y `NAGER_TIEMPO_ESPERA_MS` en `env.js` y `.env.example`

## Fase 2: Fundacional

- [X] T002 [P] `backend/src/services/reglas/festivos.reglas.js` (festivos nacionales y validación de la respuesta) + `backend/tests/unit/festivos.reglas.test.js`
- [X] T003 [P] `backend/src/services/festivos-externos.service.js` (fetch con espera máxima y errores 502/503/504)

## Fase 3: US1 — Sincronizar (P1) — HU-67

- [X] T004 [US1] `backend/tests/integration/festivos.test.js` bloque HU-67 E1–E4 (fetch simulado)
- [X] T005 [US1] Módulo `festivos/` (data-model.md Festivo.fecha, Festivo.nombre, Festivo.fuente, Festivo.estado): repository, service `sincronizar` y `asegurarAnio` (R-04), validator, controller y rutas; registro en `rutasProtegidas()`; programador

## Fase 4: US2 — Pico y placa en festivos (P1) — HU-68

- [X] T006 [US2] Bloque HU-68 E1–E3 en `festivos.test.js`
- [X] T007 [US2] `restricciones.service.evaluar` y `hoy` con festivos; reporte de restringidos en festivo (R-05)

## Fase 5: US3 — Administrar (P2) — HU-69

- [X] T008 [US3] Bloque HU-69 E1–E3 en `festivos.test.js`
- [X] T009 [US3] `listar`, `crear` y `cambiarEstado` (R-06); GET, POST y PATCH estado

## Fase 6: Interfaz (Atomic Design)

- [X] T010 [P] Servicio `js/services/festivos.service.js`; caso festivo en `moleculas/aviso-pico-placa.js` (+ marcado en `partes-pico-placa.js`)
- [X] T011 `herramientas/paginas-016.js` + regenerar: `festivos.html`; menú «Festivos» (`restricciones.crear`, Configuración)
- [X] T012 [US1] [US3] `views/festivos.view.js`

## Fase 7: Pulido

- [X] T013 Carpeta Postman `casos/016-festivos-pico-placa.js`; `npm run test:api` en verde dos veces seguidas
- [X] T014 [P] `README.md` (endpoints, variables, esquema 2.3.0 y pantalla)
- [X] T015 Cobertura del service ≥ 80 %, lint, `herramientas/verificar-front.js`, revisión de que no queden textos en inglés y prueba manual en escritorio y a 375 px (cobertura 99 %, lint y verificar-front en verde; la prueba manual en el navegador queda a cargo de la usuaria)
- [X] T016 Verificar que cada escenario HU-67..HU-69 tenga su prueba y su caso Postman y marcar `[X]`

## Dependencias

- T001–T003 antes de todo. US1 → US2 → US3.
- La interfaz (T010–T012) después de las fases 3–5.

## Estrategia

MVP = US1 + US2 (sincronizar y aplicar). US3 cubre los ajustes del Administrador.
