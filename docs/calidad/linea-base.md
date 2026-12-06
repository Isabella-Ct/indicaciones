# Línea base previa al refactor de estructura

Rama `refactor/estructura-capas` (creada desde `develop`, idéntico a `main` en la release 1.0.0). Entorno: Node v24.19.0, MySQL 8 local, BD `parqueaderodb_test`.

## Resultados

| Métrica | Valor |
|---|---|
| Suites de prueba | 51 (51 pasan) |
| Pruebas | **477** (477 pasan, 0 fallan) |
| Lint (`npm run lint`) | 0 errores, 0 avisos |
| Cobertura de `src/modules/**/*.service.js` (sentencias / ramas / funciones / líneas) | **96.71 % / 86.25 % / 99.25 % / 99.40 %** |

La métrica a comparar tras el refactor es la misma, sobre `src/services/**/*.service.js`. Aparte se reportará la cobertura ampliada (`services` + `models` + `services/reglas`).

> Nota de entorno: la primera corrida dio 19 fallos por `429` en `acceso.test.js` y `reportes.test.js`, porque el `.env.test` recién creado copió `LOGIN_LIMITE_IP=20` de `.env.example`. Con `LOGIN_LIMITE_IP=1000` (solo `.env.test`, no versionado) las 477 pruebas pasan. No es un defecto del código.

## Diferencias entre el prompt y el proyecto real

- Hay **16 specs**, no 15; ninguna tenía `## Clarifications`.
- El código es **CommonJS** y se mantiene así.
- No existen `shared/`, `db/` ni `jobs/`: sus equivalentes son `utils/`, `config/db.js` y `tareas/programador.js`.
- `node-cron` no es dependencia y la constitución §VII lo excluye; `config/tareas.js` conserva la programación con `setTimeout`.
- No existe middleware `requestId`; crearlo sería funcionalidad nueva, así que no se añade.
- La tabla de cajas es `cierre_caja`, no `turno_caja`: el model es `cierre-caja.model.js`.
- Los validadores se llaman `*.validator.js` (no `*.schemas.js`).

## Reglas de mapeo adicionales

- `utils/bitacora` y `utils/consecutivos` ejecutan SQL → `models/bitacora.model.js` y `models/consecutivo.model.js`. En `utils/` no puede quedar SQL (`utils/sql.js` solo contiene helpers puros).
- Una entidad por model: `auth` → `sesion`, `token-recuperacion` e `intento-acceso`; `facturas` y `caja` → `factura`, `pago` y `cierre-caja`; `liquidaciones` → `liquidacion.model.js`; `disponibilidad` reutiliza `celda.model.js`; `salud` hace el ping a la BD desde `models/salud.model.js` (el controller no toca `config/database`).
- `reportes` no es una entidad: `reporte.model.js` agrupa solo las consultas agregadas (sin clase). Es la única excepción al patrón 3.4.
- `integrations/correo.js` → `services/correo.service.js`; `integrations/nager.js` → `services/festivos-externos.service.js`; `tareas/programador.js` → `config/tareas.js` + `services/tareas.service.js`.
- `config/db.js` → `config/database.js`; `config/constantes.js` → `utils/constantes.js`.
- Nombres de archivos de controllers, routes, services y validadores conservan el plural actual del módulo.

## Mapeo archivo por archivo (`backend/src/`)

| Actual | Destino |
|---|---|
| `app.js` | `config/app.js` |
| `config/constantes.js` | `utils/constantes.js` |
| `config/db.js` | `config/database.js` |
| `config/env.js` | `config/env.js` |
| `integrations/correo.js` | `services/correo.service.js` |
| `integrations/nager.js` | `services/festivos-externos.service.js` |
| `middlewares/authenticate.js` | `middleware/auth.js` |
| `middlewares/authorize.js` | `middleware/authorize.js` |
| `middlewares/error-handler.js` | middleware/errorHandler.js + middleware/notFound.js |
| `middlewares/integracion.js` | `middleware/apiKey.js` |
| `middlewares/rate-limit.js` | `middleware/rate-limit.js` |
| `middlewares/subir-foto.js` | `middleware/upload.js` |
| `middlewares/validate.js` | `middleware/validate.js` |
| `modules/alertas/alertas.controller.js` | `controllers/alertas.controller.js` |
| `modules/alertas/alertas.reglas.js` | `services/reglas/alertas.reglas.js` |
| `modules/alertas/alertas.repository.js` | `models/alerta.model.js` |
| `modules/alertas/alertas.routes.js` | `routes/alertas.routes.js` |
| `modules/alertas/alertas.service.js` | `services/alertas.service.js` |
| `modules/alertas/alertas.validator.js` | `utils/validadores/alertas.validador.js` |
| `modules/auth/auth.controller.js` | `controllers/auth.controller.js` |
| `modules/auth/auth.reglas.js` | `services/reglas/auth.reglas.js` |
| `modules/auth/auth.repository.js` | models/sesion.model.js, token-recuperacion.model.js, intento-acceso.model.js (+ lecturas de usuario/rol vía usuario.model.js y rol.model.js) |
| `modules/auth/auth.routes.js` | `routes/auth.routes.js` |
| `modules/auth/auth.service.js` | `services/auth.service.js` |
| `modules/auth/auth.validator.js` | `utils/validadores/auth.validador.js` |
| `modules/caja/caja.controller.js` | `controllers/caja.controller.js` |
| `modules/caja/caja.repository.js` | models/cierre-caja.model.js (la tabla real es cierre_caja; pagos vía pago.model.js) |
| `modules/caja/caja.routes.js` | `routes/caja.routes.js` |
| `modules/caja/caja.service.js` | `services/caja.service.js` |
| `modules/caja/caja.validator.js` | `utils/validadores/caja.validador.js` |
| `modules/celdas/celdas.controller.js` | `controllers/celdas.controller.js` |
| `modules/celdas/celdas.reglas.js` | `services/reglas/celdas.reglas.js` |
| `modules/celdas/celdas.repository.js` | `models/celda.model.js` |
| `modules/celdas/celdas.routes.js` | `routes/celdas.routes.js` |
| `modules/celdas/celdas.service.js` | `services/celdas.service.js` |
| `modules/celdas/celdas.validator.js` | `utils/validadores/celdas.validador.js` |
| `modules/descuentos/descuentos.controller.js` | `controllers/descuentos.controller.js` |
| `modules/descuentos/descuentos.reglas.js` | `services/reglas/descuentos.reglas.js` |
| `modules/descuentos/descuentos.repository.js` | `models/descuento.model.js` |
| `modules/descuentos/descuentos.routes.js` | `routes/descuentos.routes.js` |
| `modules/descuentos/descuentos.service.js` | `services/descuentos.service.js` |
| `modules/descuentos/descuentos.validator.js` | `utils/validadores/descuentos.validador.js` |
| `modules/disponibilidad/disponibilidad.repository.js` | `models/(reutiliza celda.model.js)` |
| `modules/disponibilidad/disponibilidad.routes.js` | `routes/disponibilidad.routes.js` |
| `modules/disponibilidad/disponibilidad.service.js` | `services/disponibilidad.service.js` |
| `modules/facturas/factura.pdf.js` | `utils/pdf-factura.js` |
| `modules/facturas/facturas.controller.js` | `controllers/facturas.controller.js` |
| `modules/facturas/facturas.repository.js` | models/factura.model.js, pago.model.js |
| `modules/facturas/facturas.routes.js` | `routes/facturas.routes.js` |
| `modules/facturas/facturas.service.js` | `services/facturas.service.js` |
| `modules/facturas/facturas.validator.js` | `utils/validadores/facturas.validador.js` |
| `modules/festivos/festivos.controller.js` | `controllers/festivos.controller.js` |
| `modules/festivos/festivos.reglas.js` | `services/reglas/festivos.reglas.js` |
| `modules/festivos/festivos.repository.js` | `models/festivo.model.js` |
| `modules/festivos/festivos.routes.js` | `routes/festivos.routes.js` |
| `modules/festivos/festivos.service.js` | `services/festivos.service.js` |
| `modules/festivos/festivos.validator.js` | `utils/validadores/festivos.validador.js` |
| `modules/incidencias/incidencias.controller.js` | `controllers/incidencias.controller.js` |
| `modules/incidencias/incidencias.reglas.js` | `services/reglas/incidencias.reglas.js` |
| `modules/incidencias/incidencias.repository.js` | models/incidencia.model.js (+ seguimiento_incidencia) |
| `modules/incidencias/incidencias.routes.js` | `routes/incidencias.routes.js` |
| `modules/incidencias/incidencias.service.js` | `services/incidencias.service.js` |
| `modules/incidencias/incidencias.validator.js` | `utils/validadores/incidencias.validador.js` |
| `modules/lecturas/lecturas.controller.js` | `controllers/lecturas.controller.js` |
| `modules/lecturas/lecturas.repository.js` | `models/lectura-placa.model.js` |
| `modules/lecturas/lecturas.routes.js` | `routes/lecturas.routes.js` |
| `modules/lecturas/lecturas.service.js` | `services/lecturas.service.js` |
| `modules/lecturas/lecturas.validator.js` | `utils/validadores/lecturas.validador.js` |
| `modules/liquidaciones/liquidaciones.controller.js` | `controllers/liquidaciones.controller.js` |
| `modules/liquidaciones/liquidaciones.reglas.js` | `services/reglas/liquidaciones.reglas.js` |
| `modules/liquidaciones/liquidaciones.repository.js` | `models/liquidacion.model.js` |
| `modules/liquidaciones/liquidaciones.service.js` | `services/liquidaciones.service.js` |
| `modules/membresias/membresias.controller.js` | `controllers/membresias.controller.js` |
| `modules/membresias/membresias.reglas.js` | `services/reglas/membresias.reglas.js` |
| `modules/membresias/membresias.repository.js` | `models/membresia.model.js` |
| `modules/membresias/membresias.routes.js` | `routes/membresias.routes.js` |
| `modules/membresias/membresias.service.js` | `services/membresias.service.js` |
| `modules/membresias/membresias.validator.js` | `utils/validadores/membresias.validador.js` |
| `modules/movimientos/movimientos.controller.js` | `controllers/movimientos.controller.js` |
| `modules/movimientos/movimientos.reglas.js` | `services/reglas/movimientos.reglas.js` |
| `modules/movimientos/movimientos.repository.js` | models/movimiento.model.js (+ ingreso_rechazado) |
| `modules/movimientos/movimientos.routes.js` | `routes/movimientos.routes.js` |
| `modules/movimientos/movimientos.service.js` | `services/movimientos.service.js` |
| `modules/movimientos/movimientos.validator.js` | `utils/validadores/movimientos.validador.js` |
| `modules/notificaciones/notificaciones.controller.js` | `controllers/notificaciones.controller.js` |
| `modules/notificaciones/notificaciones.reglas.js` | `services/reglas/notificaciones.reglas.js` |
| `modules/notificaciones/notificaciones.repository.js` | `models/notificacion.model.js` |
| `modules/notificaciones/notificaciones.routes.js` | `routes/notificaciones.routes.js` |
| `modules/notificaciones/notificaciones.service.js` | `services/notificaciones.service.js` |
| `modules/notificaciones/notificaciones.validator.js` | `utils/validadores/notificaciones.validador.js` |
| `modules/parqueaderos/parqueaderos.controller.js` | `controllers/parqueaderos.controller.js` |
| `modules/parqueaderos/parqueaderos.repository.js` | models/parqueadero.model.js, puerta-acceso.model.js |
| `modules/parqueaderos/parqueaderos.routes.js` | `routes/parqueaderos.routes.js` |
| `modules/parqueaderos/parqueaderos.service.js` | `services/parqueaderos.service.js` |
| `modules/parqueaderos/parqueaderos.validator.js` | `utils/validadores/parqueaderos.validador.js` |
| `modules/planes/planes.controller.js` | `controllers/planes.controller.js` |
| `modules/planes/planes.repository.js` | `models/plan-membresia.model.js` |
| `modules/planes/planes.routes.js` | `routes/planes.routes.js` |
| `modules/planes/planes.service.js` | `services/planes.service.js` |
| `modules/planes/planes.validator.js` | `utils/validadores/planes.validador.js` |
| `modules/reportes/reportes.controller.js` | `controllers/reportes.controller.js` |
| `modules/reportes/reportes.pdf.js` | `utils/pdf-reportes.js` |
| `modules/reportes/reportes.reglas.js` | `services/reglas/reportes.reglas.js` |
| `modules/reportes/reportes.repository.js` | models/reporte.model.js (solo consultas agregadas: no es una entidad) |
| `modules/reportes/reportes.routes.js` | `routes/reportes.routes.js` |
| `modules/reportes/reportes.service.js` | `services/reportes.service.js` |
| `modules/reportes/reportes.validator.js` | `utils/validadores/reportes.validador.js` |
| `modules/reservas/reservas.controller.js` | `controllers/reservas.controller.js` |
| `modules/reservas/reservas.reglas.js` | `services/reglas/reservas.reglas.js` |
| `modules/reservas/reservas.repository.js` | `models/reserva.model.js` |
| `modules/reservas/reservas.routes.js` | `routes/reservas.routes.js` |
| `modules/reservas/reservas.service.js` | `services/reservas.service.js` |
| `modules/reservas/reservas.validator.js` | `utils/validadores/reservas.validador.js` |
| `modules/restricciones/restricciones.controller.js` | `controllers/restricciones.controller.js` |
| `modules/restricciones/restricciones.reglas.js` | `services/reglas/restricciones.reglas.js` |
| `modules/restricciones/restricciones.repository.js` | `models/restriccion-placa.model.js` |
| `modules/restricciones/restricciones.routes.js` | `routes/restricciones.routes.js` |
| `modules/restricciones/restricciones.service.js` | `services/restricciones.service.js` |
| `modules/restricciones/restricciones.validator.js` | `utils/validadores/restricciones.validador.js` |
| `modules/roles/roles.controller.js` | `controllers/roles.controller.js` |
| `modules/roles/roles.reglas.js` | `services/reglas/roles.reglas.js` |
| `modules/roles/roles.repository.js` | models/rol.model.js (+ rol_permiso), permiso.model.js |
| `modules/roles/roles.routes.js` | `routes/roles.routes.js` |
| `modules/roles/roles.service.js` | `services/roles.service.js` |
| `modules/roles/roles.validator.js` | `utils/validadores/roles.validador.js` |
| `modules/salud/salud.controller.js` | `controllers/salud.controller.js` |
| `modules/salud/salud.routes.js` | `routes/salud.routes.js` |
| `modules/tarifas/tarifas.controller.js` | `controllers/tarifas.controller.js` |
| `modules/tarifas/tarifas.reglas.js` | `services/reglas/tarifas.reglas.js` |
| `modules/tarifas/tarifas.repository.js` | `models/tarifa.model.js` |
| `modules/tarifas/tarifas.routes.js` | `routes/tarifas.routes.js` |
| `modules/tarifas/tarifas.service.js` | `services/tarifas.service.js` |
| `modules/tarifas/tarifas.validator.js` | `utils/validadores/tarifas.validador.js` |
| `modules/tickets/tickets.controller.js` | `controllers/tickets.controller.js` |
| `modules/tickets/tickets.repository.js` | `models/ticket.model.js` |
| `modules/tickets/tickets.routes.js` | `routes/tickets.routes.js` |
| `modules/tickets/tickets.service.js` | `services/tickets.service.js` |
| `modules/tickets/tickets.validator.js` | `utils/validadores/tickets.validador.js` |
| `modules/usuarios/usuarios.controller.js` | `controllers/usuarios.controller.js` |
| `modules/usuarios/usuarios.reglas.js` | `services/reglas/usuarios.reglas.js` |
| `modules/usuarios/usuarios.repository.js` | `models/usuario.model.js` |
| `modules/usuarios/usuarios.routes.js` | `routes/usuarios.routes.js` |
| `modules/usuarios/usuarios.service.js` | `services/usuarios.service.js` |
| `modules/usuarios/usuarios.validator.js` | `utils/validadores/usuarios.validador.js` |
| `modules/vehiculos/vehiculos.controller.js` | `controllers/vehiculos.controller.js` |
| `modules/vehiculos/vehiculos.reglas.js` | `services/reglas/vehiculos.reglas.js` |
| `modules/vehiculos/vehiculos.repository.js` | models/vehiculo.model.js (+ historial_propietario) |
| `modules/vehiculos/vehiculos.routes.js` | `routes/vehiculos.routes.js` |
| `modules/vehiculos/vehiculos.service.js` | `services/vehiculos.service.js` |
| `modules/vehiculos/vehiculos.validator.js` | `utils/validadores/vehiculos.validador.js` |
| `server.js` | `index.js` |
| `tareas/programador.js` | config/tareas.js (programación) + services/tareas.service.js (lógica) |
| `utils/archivos.js` | `utils/archivos.js` |
| `utils/bitacora.js` | models/bitacora.model.js (ejecuta SQL) |
| `utils/consecutivos.js` | models/consecutivo.model.js (ejecuta SQL) |
| `utils/csv.js` | `utils/csv.js` |
| `utils/dinero.js` | `utils/dinero.js` |
| `utils/errores.js` | `utils/errores.js` |
| `utils/fechas.js` | `utils/fechas.js` |
| `utils/paginacion.js` | `utils/paginacion.js` |
| `utils/pdf.js` | `utils/pdf.js` |
| `utils/placas.js` | `utils/placas.js` |
| `utils/reloj.js` | `utils/reloj.js` |
| `utils/respuesta.js` | `utils/respuesta.js` |
| `utils/sql.js` | `utils/sql.js` |
