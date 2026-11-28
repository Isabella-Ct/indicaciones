# Tareas: Monitoreo, placas y alertas

**Entrada**: documentos de diseño en `specs/014-monitoreo-alertas/` (spec, plan, research, data-model, contracts, quickstart, frontend-integration)

**Pruebas**: obligatorias (constitución §VI): cada escenario de HU-59..HU-62 tiene su prueba Jest y su caso Postman (los que dependen del reloj o de un correo caído, solo en Jest).

**Organización**: por historia de usuario en el orden de prioridad del plan; `[P]` = se puede hacer en paralelo (archivos distintos).

## Fase 1: Preparación

- [X] T001 `CLAVE_INTEGRACION_PLACAS` y `LECTURA_UMBRAL_CONFIANZA` en `backend/src/config/env.js` y `.env.example`; `backend/src/middlewares/integracion.js` (research R-02); nota en `CAMBIOS.md`

## Fase 2: Fundacional

- [X] T002 [P] `alertas.reglas.js` (enlace, ocupación alta, permanencia larga) y `notificaciones.reglas.js` (intentos) + pruebas unitarias
- [X] T003 `alertas.service.crear` (con `unica`) y `notificaciones.service` (`crear`, `enviar`, `reintentar`); `reservas.service` pasa a usarlo (las pruebas de la 012 siguen en verde)

## Fase 3: US2 — Alertas (P1) — HU-60

- [X] T004 [US2] `backend/tests/integration/alertas.test.js` HU-60 E1–E3
- [X] T005 [US2] Generadores: pico y placa y ocupación en `movimientos.service`; `controlarPermanencias` (R-04); módulo `alertas/` con GET y PATCH (data-model.md Alerta.leida)

## Fase 4: US3 — Notificar a los clientes (P2) — HU-61

- [X] T006 [US3] `backend/tests/integration/notificaciones.test.js` HU-61 E1–E4
- [X] T007 [US3] `membresias.avisarVencimientos` en el proceso diario; `facturas.emitir` con la notificación «factura»; emitir al suscribir y renovar membresías; `reintentar` en el programador (R-06; data-model.md Notificacion.enviada, Notificacion.intentos_envio)

## Fase 5: US1 — Lecturas de placa (P3) — HU-59

- [X] T008 [US1] `backend/tests/integration/lecturas.test.js` HU-59 E1–E3 (incluye el uso en entrada y salida)
- [X] T009 [US1] Módulo `lecturas/` (data-model.md LecturaPlaca.placa_leida, LecturaPlaca.confianza, LecturaPlaca.estado) con POST (clave), GET y descarte; `idLectura` y `confirmarLectura` en la entrada y la salida (R-03)

## Fase 6: US4 — Mis notificaciones (P3) — HU-62

- [X] T010 [US4] Bloque HU-62 E1–E2 en `notificaciones.test.js`
- [X] T011 [US4] `GET /usuarios/me/notificaciones` y `PATCH /notificaciones/:id/lectura` (R-07; data-model.md Notificacion.leida)

## Fase 7: Interfaz (Atomic Design)

- [X] T012 [P] Organismo `organismos/campana.js`; servicios `lecturas`, `alertas` y `notificaciones`
- [X] T013 Campanas en el encabezado (`armar-paginas.js`) + `views/campanas.view.js` en todas las páginas internas; `paginas-014.js`: `alertas.html` y `notificaciones.html`; menú
- [X] T014 [US1] Lectura precargada en `movimientos.html` / `views/movimientos.view.js`
- [X] T015 [US2] [US4] `views/alertas.view.js` y `views/notificaciones.view.js`

## Fase 8: Pulido

- [ ] T016 Carpeta Postman `casos/014-monitoreo-alertas.js` (+ clave en `local.postman_environment.json`); `npm run test:api` en verde dos veces seguidas
- [ ] T017 [P] `README.md` (endpoints, variables y pantallas)
- [ ] T018 Cobertura de los services ≥ 80 %, lint, `herramientas/verificar-front.js`, revisión de que no queden textos en inglés y prueba manual en escritorio y a 375 px
- [ ] T019 Verificar que cada escenario HU-59..HU-62 tenga su prueba (y su caso Postman cuando no depende del reloj ni del correo) y marcar `[X]`

## Dependencias

- T001–T003 antes de todo. US2 → US3 → US1 → US4.
- La interfaz (T012–T015) después de las fases 3–6.

## Estrategia

MVP = US2 (las alertas que ya se generan, en una bandeja). US3 completa los avisos al cliente; US1 y US4 son de prioridad baja.
