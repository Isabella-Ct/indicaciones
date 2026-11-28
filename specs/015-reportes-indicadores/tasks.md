# Tareas: Reportes e indicadores

**Entrada**: documentos de diseño en `specs/015-reportes-indicadores/` (spec, plan, research, data-model, contracts, quickstart, frontend-integration)

**Pruebas**: obligatorias (constitución §VI): cada escenario de HU-63..HU-66 tiene su prueba Jest y su caso Postman.

**Organización**: por historia de usuario en el orden del plan; `[P]` = se puede hacer en paralelo (archivos distintos).

## Fase 1: Preparación

- [X] T001 Nota en `backend/database/CAMBIOS.md` (sin cambios de esquema ni de semilla)

## Fase 2: Fundacional

- [X] T002 [P] `backend/src/modules/reportes/reportes.reglas.js` (rangos, periodos, tabla de calor, resumen de ingresos) + `backend/tests/unit/reportes.reglas.test.js`
- [X] T003 [P] `reportes.pdf.js` (tabla A4 horizontal) y la exportación común CSV/PDF en el controlador; middleware que exige `reportes.exportar` con `formato`

## Fase 3: US1 — Operativos (P1) — HU-63

- [X] T004 [US1] `backend/tests/integration/reportes.test.js` bloque HU-63 E1–E5
- [X] T005 [US1] Repository, service, validator y rutas de usuarios, vehículos, entradas, salidas e incidencias (R-04); registro en `rutasProtegidas()`

## Fase 4: US3 — Financiero (P1) — HU-65

- [X] T006 [US3] Bloque HU-65 E1–E3 en `reportes.test.js`
- [X] T007 [US3] `ingresos` (R-06)

## Fase 5: US2 — Ocupación y uso (P2) — HU-64

- [X] T008 [US2] Bloque HU-64 E1–E4 en `reportes.test.js`
- [X] T009 [US2] `restringidos`, `ocupacionDiaria`, `celdasTop`, `vehiculosTop`, `horasPico` (R-05)

## Fase 6: US4 — Tablero (P2) — HU-66

- [X] T010 [US4] `backend/tests/integration/indicadores.test.js` HU-66 E1–E3
- [X] T011 [US4] `indicadores` (R-07) y `GET /indicadores`

## Fase 7: Interfaz (Atomic Design)

- [ ] T012 [P] Organismo `tabla-reporte.js`, molécula `mapa-calor.js`; servicio `reportes.service.js`
- [ ] T013 `herramientas/paginas-015.js` + regenerar: `reportes.html`, `tablero.html`; menú «Tablero» (primero) y «Reportes»
- [ ] T014 [US1] [US2] [US3] `views/reportes.view.js` (pestañas, filtros, generar, CSV, PDF)
- [ ] T015 [US4] `views/tablero.view.js`

## Fase 8: Pulido

- [ ] T016 Carpeta Postman `casos/015-reportes-indicadores.js`; `npm run test:api` en verde dos veces seguidas
- [ ] T017 [P] `README.md` (endpoints y pantallas)
- [ ] T018 Cobertura del service ≥ 80 %, lint, `herramientas/verificar-front.js`, revisión de que no queden textos en inglés y prueba manual en escritorio y a 375 px
- [ ] T019 Verificar que cada escenario HU-63..HU-66 tenga su prueba y su caso Postman y marcar `[X]`

## Dependencias

- T001–T003 antes de todo. US1 → US3 → US2 → US4.
- La interfaz (T012–T015) después de las fases 3–6.

## Estrategia

MVP = US1 + US3 (listados y financiero, prioridad Alta). US2 y US4 agregan el análisis y el tablero.
