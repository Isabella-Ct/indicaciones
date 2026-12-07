# Sistema de Gestión de Parqueadero · Parking Lot ABC

Aplicación web para el **Parqueadero ABC** (Carrera 43 # 47-53, Medellín, servicio 24 horas para carros y motos). Es un monolito **Node.js 20 + Express + MySQL 8** que expone la API REST `/api/v1` y sirve un frontend en HTML, CSS y JavaScript vanilla con el sistema de diseño **PARKO**.

Se construye con **Spec-Driven Development (GitHub spec-kit)** y **Gitflow**, una spec por módulo:

| Fuente | Ruta |
|---|---|
| Constitución | [.specify/memory/constitution.md](.specify/memory/constitution.md) |
| Requerimientos (SRS v2.0) | [docs/SRS-Parking_Lot-v2.0.md](docs/SRS-Parking_Lot-v2.0.md) |
| Historias de usuario (66 HU) | [docs/historias-usuario-Parking_Lot.md](docs/historias-usuario-Parking_Lot.md) |
| Specs, planes y tareas | [specs/](specs/) |
| Esquema de BD y cambios | [backend/database/](backend/database/) · [CAMBIOS.md](backend/database/CAMBIOS.md) |
| Colección de pruebas de la API | [backend/docs/postman/](backend/docs/postman/) |

## Estado de las specs

| Spec | Módulo | Estado |
|---|---|---|
| `001-roles-permisos` | Roles y permisos + fundación del backend v2 | ✅ implementada |
| `002-gestion-usuarios` | Usuarios, foto, mis datos y avisos al administrador | ✅ implementada |
| `003-gestion-acceso` | Bloqueo por intentos, cambio de contraseña, autorregistro, recuperación y cierre de sesión | ✅ implementada |
| `004-parqueaderos-celdas` | Parqueaderos, puertas, celdas, mapa por piso y disponibilidad pública | ✅ implementada |
| `005-vehiculos` | Vehículos, propietario con historial y «Mis vehículos» (esquema 2.1.0) | ✅ implementada |
| `006-pico-y-placa` | Restricción de pico y placa: tabla semanal, superposición, aviso de hoy y evaluación de placas | ✅ implementada |
| `007-control-ingreso-salida` | Entradas con pico y placa y ticket, salidas con tiempo de estadía, vehículos dentro y anulación (esquema 2.2.0) | ✅ implementada |
| `008-tarifas` | Tarifas por tipo de vehículo y cliente, superposición con cierre de la anterior y consulta pública | ✅ implementada |
| `009-facturacion-pagos` | Liquidación (RN-20), pago con factura numerada, comprobante PDF de 80 mm, anulación, consultas y caja | ✅ implementada |
| `010-membresias` | Planes, suscripción con pago, renovación, cancelación, vencimiento diario y «Mi membresía» | ✅ implementada |
| `011-descuentos` | Descuentos por porcentaje o valor fijo, el de mayor valor en la liquidación, activar/inactivar | ✅ implementada |
| `012-reservas` | Reservar, cancelar, reservas del día, entrada con reserva y control cada minuto | ✅ implementada |
| `013-incidencias` | Registro con código y evidencia, alerta al Administrador, consulta, seguimiento y cierre | ✅ implementada |
| `014-monitoreo-alertas` | Lecturas de placa, alertas para el Administrador, notificaciones con reintentos y bandejas | ✅ implementada |
| `015-reportes-indicadores` | Reportes operativos, de ocupación y financiero con CSV/PDF y tablero de indicadores | ✅ implementada |
| `016-festivos-pico-placa` | API externa Nager.Date: festivos sin pico y placa, sincronización y días manuales (esquema 2.3.0) | ✅ implementada |

La versión anterior (PARKO v1, trazabilidad `REQ-`) se conserva en el tag `v0.9.0-legado`.

## Requisitos

- **Node.js 20 LTS**, 20.19 o superior (ver `backend/.nvmrc`; con nvm-windows: `nvm install 20 && nvm use 20`). ESLint 10 pide 20.19+.
- **MySQL 8** en `localhost:3306` (MySQL Server o XAMPP con MySQL 8).
- Git. Para la colección de pruebas: `npm i -g newman`.

> **Certificados TLS:** si el antivirus o el proxy de la red inspecciona HTTPS y `npm install` falla con `UNABLE_TO_GET_ISSUER_CERT`, exporta el certificado raíz de la red y ejecuta `npm config set cafile <ruta.pem>`.

## Instalación

```bash
cd backend
npm install
cp .env.example .env          # completa DB_PASSWORD y JWT_SECRET (≥ 32 caracteres)
cp .env.example .env.test     # mismo contenido con NODE_ENV=test y DB_NAME=parqueaderodb_test
npm run db:reset              # crea parqueaderodb con schema.sql + seed.sql
npm run dev                   # http://localhost:3000 (API en /api/v1)
```

Genera el `JWT_SECRET` con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Variables de entorno (`backend/.env`)

| Variable | Uso | Ejemplo |
|---|---|---|
| `PORT` | Puerto HTTP | `3000` |
| `NODE_ENV` | `development`, `test` o `production` | `development` |
| `TZ` | Zona horaria del proceso (no cambiar) | `America/Bogota` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | Conexión a MySQL | `127.0.0.1`, `3306`, `root` |
| `DB_NAME` | Base de datos (`*_test` en pruebas) | `parqueaderodb` |
| `JWT_SECRET` | Firma de los tokens (≥ 32 caracteres) | — |
| `JWT_EXPIRES_IN` | Vigencia del token (RNF-SEG-03) | `8h` |
| `BCRYPT_COSTO` | Costo de bcrypt (≥ 10) | `10` |
| `CORS_ORIGIN` | Solo si el frontend se sirve desde otro origen | vacío |
| `TRUST_PROXY` | Proxies HTTPS delante de Express | `0` |
| `LOGIN_LIMITE_IP` | Peticiones por IP cada 15 min a login, registro, recuperar y restablecer (en desarrollo, 200 para correr Newman varias veces) | `20` |
| `URL_PUBLICA` | Base de los enlaces de recuperación que llegan por correo | `http://localhost:3000` |
| `RESERVA_ANTICIPACION_DIAS` | Días máximos de anticipación de una reserva (spec 012, TBD-07) | `7` |
| `RESERVA_MINUTOS_ESPERA` | Minutos que la celda reservada espera al vehículo antes de vencer (TBD-07) | `30` |
| `CLAVE_INTEGRACION_PLACAS` | Clave del servicio de reconocimiento de placas (`X-Clave-Integracion`); obligatoria en producción | en desarrollo, `parko-desarrollo-clave-placas` |
| `LECTURA_UMBRAL_CONFIANZA` | Confianza mínima (%) de una lectura para no pedir confirmación (RN-29) | `85` |
| `NAGER_URL` | URL base de la API externa de festivos Nager.Date (spec 016) | `https://date.nager.at/api/v3` |
| `NAGER_TIEMPO_ESPERA_MS` | Espera máxima de la respuesta de Nager.Date (500–30000 ms); al vencerse responde 504 | `5000` |
| `CORREO_TRANSPORTE` | `smtp`, `archivo` (`.eml` en `backend/correos/`) o `memoria` (pruebas) | `archivo` |
| `CORREO_REMITENTE` | Remitente de los correos | `Parking Lot ABC <no-responder@…>` |
| `SMTP_HOST`, `SMTP_PUERTO`, `SMTP_SEGURO`, `SMTP_USUARIO`, `SMTP_CLAVE` | Servidor SMTP (solo con `smtp`; TBD-09) | — |

`.env` y `.env.test` nunca se suben al repositorio.

## Usuarios de prueba

Todos inician sesión con **tipo y número de documento + contraseña**.

| Rol | Documento | Contraseña | Nombre | Nota |
|---|---|---|---|---|
| Administrador | CC 1000000001 | `Admin2026*` | Laura Gómez Restrepo | todos los permisos |
| Operador | CC 1000000002 | `Operador2026*` | Juan Pérez Álvarez | operación diaria |
| Supervisor de turno | CC 1000000003 | `Operador2026*` | Sebastián Duque Mejía | rol no base |
| Cliente | CC 1000000004 | `Cliente2026*` | Andrea Salcedo Ríos | |
| Cliente | CE 1000000005 | `Cliente2026*` | Carlos Medina Toro | |
| Cliente | CC 1000000006 | `Cliente2026*` | Valentina Ospina Gil | debe cambiar la contraseña (spec 003) |
| Cliente inactivo | CC 1000000009 | `Cliente2026*` | Mateo Cardona Ruiz | no puede iniciar sesión |

Para regenerar los hashes de la semilla: `npm run db:seed:generar`.

Los usuarios que registra el administrador u operador reciben por correo una **contraseña temporal** y, hasta cambiarla, la API solo les permite cambiarla o cerrar sesión (403 `CAMBIO_CONTRASENA_REQUERIDO`). Cualquier persona puede crear su cuenta de cliente en `/registro.html` y recuperar la contraseña en `/recuperar.html` (el enlace dura 30 minutos y sirve una sola vez). Con `CORREO_TRANSPORTE=archivo`, ese correo queda en `backend/correos/*.eml` (ábralo con cualquier cliente de correo).

## Scripts (`backend/`)

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor con recarga (`node --watch`) |
| `npm start` | Servidor en producción |
| `npm test` | Pruebas Jest + Supertest (recrea `parqueaderodb_test`) |
| `npm run test:cobertura` | Pruebas con cobertura (services ≥ 80 %) |
| `npm run test:api` | Colección Postman con Newman (servidor en marcha y BD recién sembrada) |
| `npm run postman:generar` | Regenera la colección desde `docs/postman/casos/*.js` |
| `npm run lint` / `npm run format` | ESLint y Prettier (backend y `frontend/src`, con las reglas de Atomic Design) |
| `npm run db:reset` | Borra y recrea la BD de `DB_NAME` (bloqueado en producción) |

## API v1

Respuesta común: `{ "ok": true, "data": …, "meta": { "page", "limit", "total" } }` o `{ "ok": false, "error": { "code", "message", "details": [{ "campo", "mensaje" }] } }`.

Códigos HTTP:
- `200`/`201`/`204` éxito;
- `400` JSON mal formado;
- `401` sin sesión válida;
- `403` sin permiso;
- `404` no existe;
- `409` conflicto o regla de negocio;
- `422` validación de campos;
- `429` demasiados intentos;
- `500` error interno sin traza.

Autenticación con `Authorization: Bearer <token>`. Listados con `?page&limit&q`.

| Método | Ruta | Permiso | HU |
|---|---|---|---|
| GET | `/api/v1/health` | público | — |
| POST | `/api/v1/auth/login` | público (bloqueo: 5 fallos en 15 min → 429) | HU-12, HU-13 |
| PUT | `/api/v1/auth/contrasena` | token (también con contraseña temporal) | HU-12 |
| POST | `/api/v1/auth/registro` | público | HU-14 |
| POST | `/api/v1/auth/recuperar` | público | HU-15 |
| POST | `/api/v1/auth/restablecer` | público | HU-15 |
| POST | `/api/v1/auth/logout` | token | HU-16 |
| GET | `/api/v1/roles?page&limit&q&estado` | `roles.ver` | HU-01, HU-03 |
| POST | `/api/v1/roles` | `roles.crear` | HU-02 |
| GET | `/api/v1/roles/:id` | `roles.ver` | HU-03 |
| PUT | `/api/v1/roles/:id` | `roles.editar` | HU-04 |
| PATCH | `/api/v1/roles/:id/estado` | `roles.cambiar_estado` | HU-05 |
| GET | `/api/v1/permisos` | `roles.ver` | HU-06 |
| POST | `/api/v1/usuarios` (JSON o multipart con `foto`) | `usuarios.crear` (Operador: solo Clientes) | HU-07 |
| GET | `/api/v1/usuarios?page&limit&q&rol&estado` | `usuarios.ver` | HU-08 |
| GET | `/api/v1/usuarios/:id` | `usuarios.ver` | HU-08 |
| GET | `/api/v1/usuarios/:id/foto` `[Propuesta]` | propia o `usuarios.ver` | HU-08 |
| PUT | `/api/v1/usuarios/:id` | `usuarios.editar` | HU-09 |
| PATCH | `/api/v1/usuarios/:id/estado` | `usuarios.cambiar_estado` | HU-10 |
| GET | `/api/v1/usuarios/me` | `perfil.ver` | HU-11 |
| PUT | `/api/v1/usuarios/me` | `perfil.editar` | HU-11 |
| POST | `/api/v1/parqueaderos` | `parqueaderos.crear` | HU-17 |
| GET | `/api/v1/parqueaderos?page&limit&q&estado` | `parqueaderos.ver` | HU-17 |
| GET | `/api/v1/parqueaderos/:id` (con puertas y resumen por piso) | `parqueaderos.ver` | HU-17 |
| PUT | `/api/v1/parqueaderos/:id` (`estado` exige `parqueaderos.cambiar_estado`) | `parqueaderos.editar` | HU-18 |
| DELETE | `/api/v1/parqueaderos/:id` (inactiva) | `parqueaderos.cambiar_estado` | HU-18 |
| GET | `/api/v1/parqueaderos/:id/puertas?uso&estado` | `parqueaderos.ver` | HU-19 |
| POST | `/api/v1/parqueaderos/:id/puertas` | `parqueaderos.editar` | HU-19 |
| PUT | `/api/v1/puertas/:id` | `parqueaderos.editar` | HU-19 |
| POST | `/api/v1/celdas` | `celdas.crear` | HU-20 |
| POST | `/api/v1/celdas/lote` (máximo 200) | `celdas.crear` | HU-20 |
| GET | `/api/v1/celdas?parqueadero&piso&tipo&estado&q&page&limit` | `celdas.ver` (placa solo con `movimientos.ver`) | HU-22 |
| GET | `/api/v1/celdas/:id` | `celdas.ver` | HU-22 |
| PUT | `/api/v1/celdas/:id` | `celdas.editar` | HU-21 |
| PATCH | `/api/v1/celdas/:id/estado` | `celdas.cambiar_estado` | HU-21 |
| DELETE | `/api/v1/celdas/:id` (inhabilita) | `celdas.cambiar_estado` | HU-21 |
| GET | `/api/v1/disponibilidad?parqueadero` | público, `Cache-Control: no-store` | HU-24 |
| POST | `/api/v1/vehiculos` (placa normalizada; `idPropietario` opcional) | `vehiculos.crear` | HU-25 |
| GET | `/api/v1/vehiculos?page&limit&q&tipo&propietario&dentro` (`propietario=ninguno`) | `vehiculos.ver` | HU-28 |
| GET | `/api/v1/vehiculos/:id` (historial y últimos 10 movimientos) | `vehiculos.ver` | HU-28 |
| PUT | `/api/v1/vehiculos/:id` | `vehiculos.editar` | HU-27 |
| PATCH | `/api/v1/vehiculos/:id/propietario` (reasignar o quitar exige `vehiculos.editar`) | `vehiculos.crear` | HU-26, HU-27 |
| GET | `/api/v1/usuarios/me/vehiculos` | `perfil.ver` | HU-28 |
| GET | `/api/v1/restricciones-placa?page&limit&tipo&dia&estado` | `restricciones.ver` | HU-29 |
| POST | `/api/v1/restricciones-placa` (dígitos `[6, 9]`, franja `HH:MM`) | `restricciones.crear` | HU-29 |
| GET | `/api/v1/restricciones-placa/hoy` | `restricciones.ver` | HU-30 |
| PUT | `/api/v1/restricciones-placa/:id` (`estado` exige `restricciones.cambiar_estado`) | `restricciones.editar` | HU-29 |
| DELETE | `/api/v1/restricciones-placa/:id` (eliminación lógica) | `restricciones.cambiar_estado` | HU-29 |
| POST | `/api/v1/movimientos` (`placa`, `idPuerta`, `tipo` si es nueva, `idCelda` opcional) | `movimientos.crear` | HU-31, HU-32 |
| GET | `/api/v1/movimientos?estado&placa&q&page&limit` (por defecto abiertos) | `movimientos.ver` | HU-33, HU-34 |
| POST | `/api/v1/movimientos/:id/salida` (`idPuerta`, `ticketExtraviado`) | `movimientos.crear` | HU-33 |
| PATCH | `/api/v1/movimientos/:id/anulacion` (Operador: 15 min) | `movimientos.anular` | HU-35 |
| GET | `/api/v1/tickets/:codigo` | `movimientos.ver` | HU-32 |
| POST | `/api/v1/tickets/:codigo/envio` | `movimientos.crear` | HU-32 |
| GET | `/api/v1/tarifas?vigentes=true` | público, `Cache-Control: no-store` | HU-38 |
| GET | `/api/v1/tarifas?tipoVehiculo&tipoCliente&estado&page&limit` | `tarifas.ver` | HU-37 |
| POST | `/api/v1/tarifas` (`cerrarAnterior` opcional) | `tarifas.crear` | HU-36 |
| PUT | `/api/v1/tarifas/:id` (si ya se usó: solo nombre y cierre) | `tarifas.editar` | HU-37 |
| PATCH | `/api/v1/tarifas/:id/estado` (`confirmar` para la única vigente) | `tarifas.cambiar_estado` | HU-37 |
| GET | `/api/v1/movimientos/:id/liquidacion` (abierto: vista previa) | `movimientos.ver` | HU-39 |
| POST | `/api/v1/pagos` (crea la factura `FV-` en la misma transacción) | `facturas.crear` | HU-40 |
| POST | `/api/v1/facturas` (emite el comprobante: tercero y PDF al correo) | `facturas.crear` | HU-41 |
| GET | `/api/v1/facturas?q&desde&hasta&metodo&estado&page&limit` (`meta.sumaTotal`) | `facturas.ver` | HU-43 |
| GET | `/api/v1/facturas/:id` | `facturas.ver` | HU-41 |
| GET | `/api/v1/facturas/:id/pdf` (80 mm) | `facturas.ver` o el Cliente dueño | HU-41, HU-43 |
| PATCH | `/api/v1/facturas/:id/anulacion` | `facturas.anular` | HU-42 |
| GET | `/api/v1/usuarios/me/facturas` | `perfil.ver` | HU-43 |
| GET | `/api/v1/caja/turno-actual` | `caja.ver` | HU-44 |
| POST | `/api/v1/caja/cierres` | `caja.crear` | HU-44 |
| GET | `/api/v1/caja/cierres` (Administrador: todos; los demás: los suyos) | `caja.ver` | HU-44 |
| GET | `/api/v1/planes-membresia?estado&tipoVehiculo&q&page&limit` | `planes.ver` | HU-45, HU-48 |
| POST | `/api/v1/planes-membresia` | `planes.crear` | HU-45 |
| PUT | `/api/v1/planes-membresia/:id` | `planes.editar` | HU-45 |
| PATCH | `/api/v1/planes-membresia/:id/estado` | `planes.cambiar_estado` | HU-45 |
| POST | `/api/v1/membresias` (membresía, factura `FV-` y pago en la misma transacción) | `membresias.crear` (Cliente: solo sus vehículos) | HU-46 |
| GET | `/api/v1/membresias?q&estado&page&limit` `[Propuesta]` | `membresias.ver` | HU-47 |
| POST | `/api/v1/membresias/:id/renovacion` | `membresias.editar` | HU-47 |
| PATCH | `/api/v1/membresias/:id/cancelacion` | `membresias.editar` | HU-47 |
| GET | `/api/v1/usuarios/me/membresias` | `perfil.ver` | HU-48 |
| GET | `/api/v1/descuentos?q&estado&tipoVehiculo&tipoCliente&page&limit` | `descuentos.ver` | HU-49 |
| POST | `/api/v1/descuentos` | `descuentos.crear` | HU-49 |
| PUT | `/api/v1/descuentos/:id` | `descuentos.editar` | HU-49 |
| PATCH | `/api/v1/descuentos/:id/estado` (activar uno vencido → 422) | `descuentos.cambiar_estado` | HU-51 |
| GET | `/api/v1/celdas/disponibles?fecha&tipo&idParqueadero` (libres en la franja) | `celdas.ver` | HU-52 |
| POST | `/api/v1/reservas` (código `R-`, aviso por correo) | `reservas.crear` (Cliente: solo sus vehículos) | HU-52 |
| GET | `/api/v1/reservas?fecha&estado&q&page&limit` (hoy por defecto, por hora) | `reservas.ver` | HU-54 |
| PATCH | `/api/v1/reservas/:id/cancelacion` | `reservas.editar` (Cliente: solo las suyas) | HU-53 |
| GET | `/api/v1/usuarios/me/reservas` | `perfil.ver` | HU-53 |
| POST | `/api/v1/incidencias` (JSON o multipart con `evidencia` JPG/PNG ≤ 5 MB; código `INC-` y alerta) | `incidencias.crear` | HU-56 |
| GET | `/api/v1/incidencias?q&tipo&estado&desde&hasta&page&limit` | `incidencias.ver` | HU-57 |
| GET | `/api/v1/incidencias/:id` (con el seguimiento) | `incidencias.ver` | HU-57 |
| GET | `/api/v1/incidencias/:id/evidencia` `[Propuesta]` | `incidencias.ver` | HU-57 |
| POST | `/api/v1/incidencias/:id/seguimientos` | `incidencias.editar` | HU-58 |
| PATCH | `/api/v1/incidencias/:id/cierre` | `incidencias.editar` | HU-58 |
| POST | `/api/v1/lecturas-placa` (clave `X-Clave-Integracion`, sin sesión) | servicio de reconocimiento | HU-59 |
| GET | `/api/v1/lecturas-placa?puerta&estado&page&limit` | `lecturas.ver` | HU-59 |
| PATCH | `/api/v1/lecturas-placa/:id/descarte` `[Propuesta]` | `lecturas.ver` | HU-59 |
| GET | `/api/v1/alertas?leida&tipo&page&limit` (`meta.noLeidas`, `enlace`) | `alertas.ver` | HU-60 |
| PATCH | `/api/v1/alertas/:id/lectura` | `alertas.editar` | HU-60 |
| GET | `/api/v1/usuarios/me/notificaciones?leida&page&limit` (`meta.noLeidas`) | `notificaciones.ver` | HU-62 |
| PATCH | `/api/v1/notificaciones/:id/lectura` (solo las propias) | `notificaciones.editar` | HU-62 |
| GET | `/api/v1/reportes/usuarios` · `/vehiculos` (`formato=json|csv|pdf`, `page`, `limit`) | `reportes.ver` (+ `reportes.exportar` para archivos) | HU-63 |
| GET | `/api/v1/reportes/entradas` · `/salidas` · `/incidencias?desde&hasta` | `reportes.ver` | HU-63 |
| GET | `/api/v1/reportes/restringidos` · `/ocupacion-diaria?fecha` | `reportes.ver` | HU-64 |
| GET | `/api/v1/reportes/celdas-top` · `/vehiculos-top` · `/horas-pico?desde&hasta` | `reportes.ver` | HU-64 |
| GET | `/api/v1/reportes/ingresos?desde&hasta` (anuladas aparte) | `reportes.ver` | HU-65 |
| GET | `/api/v1/indicadores?periodo=hoy|semana|mes|mes_anterior` | `indicadores.ver` | HU-66 |
| POST | `/api/v1/festivos/sincronizacion` `{ anio }` (API externa Nager.Date; 502/503/504 si falla) | `restricciones.crear` | HU-67 |
| GET | `/api/v1/festivos?anio&page&limit` | `restricciones.ver` | HU-69 |
| POST | `/api/v1/festivos` `{ fecha, nombre }` (día manual; 409 si la fecha ya está) | `restricciones.crear` | HU-69 |
| PATCH | `/api/v1/festivos/:id/estado` | `restricciones.cambiar_estado` | HU-69 |

Pantallas de la 004: `celdas.html` (mapa por piso que se refresca cada 10 s; personal), `parqueaderos.html`, `parqueadero-detalle.html` (puertas), `disponibilidad.html` (Cliente) y la portada `index.html` (cupos por tipo con «Lleno», sin sesión). El paso de la celda a ocupada y a disponible con cada entrada y salida (HU-23) lo usan los movimientos de la spec 007.

Pantallas de la 005: `vehiculos.html` (búsqueda, filtros y registro), `vehiculo-detalle.html` (propietario, edición, historial y movimientos), «Agregar vehículo» en `usuario-detalle.html` y `mis-vehiculos.html` (Cliente). El esquema pasa a **2.1.0** (`historial_propietario`); para una BD existente se aplica `backend/database/migrations/001_historial_propietario.sql`.

Pantallas de la 006: `pico-placa.html` (Configuración › tabla semanal por día y tipo) y el aviso «Pico y placa hoy» en Celdas, Disponibilidad y Mis vehículos. La semilla trae el calendario de ejemplo de Medellín (lunes a viernes, 05:00–20:00); los festivos los agrega la spec 016.

Pantallas de la 007: `movimientos.html` (caseta: entrada con el aviso de pico y placa, salida por placa o ticket, vehículos dentro con más de 24 h resaltados y anulación) y `ticket.html` (vista de impresión de 80 mm y envío por correo). El esquema pasa a **2.2.0** (`ticket.extraviado`, `ingreso_rechazado`); para una BD existente se aplica `migrations/002_ingresos_rechazados_y_ticket_extraviado.sql`. La hora de entrada y salida la pone el servidor (`utils/reloj.js`); el valor a pagar lo calcula la spec 009.

Pantallas de la 008: `tarifas.html` (Configuración › Tarifas; solo lectura para Operador y Cliente) y la sección «Tarifas» de la portada pública (vigentes y programadas).

Pantallas de la 009: cobro en `movimientos.html` (liquidación con su detalle, método de pago, cambio en vivo y tercero), `facturas.html` (filtros y total filtrado), `factura.html` (comprobante de 80 mm, PDF, envío por correo, tercero y anulación), `caja.html` (cuadre del turno y cierres) y `mis-facturas.html` (Cliente). La facturación electrónica DIAN no se integra (TBD-02): las facturas quedan «pendientes de envío electrónico».

Pantallas de la 010: `planes.html` (Configuración › Planes de membresía), `membresias.html` (listado, nueva suscripción con pago, renovar y cancelar) y `mi-membresia.html` (Cliente: vigencia con días restantes, aviso de renovación a 5 días o menos, historial de pagos, planes disponibles y suscripción de sus vehículos con tarjeta, transferencia o QR). El servidor marca las membresías vencidas al iniciar y cada día a las 00:05 de Bogotá (`src/config/tareas.js` y `src/services/tareas.service.js`). La semilla trae 5 planes y ninguna membresía.

Pantallas de la 011: `descuentos.html` (Configuración › Descuentos: listado, nuevo, editar y activar/inactivar con confirmación) y la fila «Descuento» en el cobro de `movimientos.html` y en el comprobante de `factura.html`. La liquidación (`GET /movimientos/:id/liquidacion` y la salida) aplica, como máximo, el descuento activo y vigente a la hora de salida que más descuenta y devuelve `descuento`; con membresía o sin valor bruto no se aplica ninguno. La semilla trae 3 descuentos, ninguno vigente en noviembre de 2026.

Pantallas de la 012: `mis-reservas.html` (Cliente: reservar con fecha, hora y celda libre o automática; cancelar) y `reservas.html` (personal: las del día por hora, con estado y búsqueda). La entrada de un vehículo dentro de su franja (inicio + 30 min) usa la celda reservada y cumple la reserva (`reserva` en la respuesta de `POST /movimientos`). El servidor corre cada minuto el control de reservas (`src/config/tareas.js` y `src/services/tareas.service.js`): marca la celda como reservada desde la hora de inicio (o reasigna otra si está ocupada) y vence las no usadas, liberando la celda y avisando al cliente por correo.

Pantallas de la 013: `incidencias.html` (listado con búsqueda por código o placa y filtros; «Nueva incidencia» con placa registrada u ocasional, fecha no futura, descripción y evidencia) e `incidencia.html` (detalle con la evidencia privada, historial de seguimiento, nota y cierre con solución). Cada incidencia genera una alerta de tipo «incidencia» para el Administrador (la bandeja es de la spec 014); una cerrada ya no admite cambios. La evidencia se guarda en `backend/uploads/incidencias/` (fuera de git).

Pantallas de la 014: campanas de Alertas (Administrador) y Notificaciones (todos) en el encabezado de todas las páginas internas, `alertas.html` y `notificaciones.html`; en `movimientos.html`, la lectura de placa pendiente de la puerta de entrada y de salida con «Usar placa» (las dudosas piden confirmación) y «Descartar». Alertas: pico y placa, incidencia, ocupación de más del 90 % por tipo, permanencia de 24 horas, salida sin tarifa y lectura dudosa. Las entradas y salidas aceptan `idLectura` y `confirmarLectura`. Las notificaciones al cliente (reservas, membresía 5 días antes, facturas con PDF) se reintentan por correo hasta 3 veces; el control de permanencias y los reintentos corren cada minuto y el aviso de membresías cada día.

Pantallas de la 015: `tablero.html` (Inicio del Administrador: ocupación actual por tipo, membresías activas, incidencias abiertas y, por periodo, entradas, salidas, estadía promedio e ingresos) y `reportes.html` (selector agrupado de los 11 reportes con su rango o fecha, resumen, tabla, tabla de calor de horas pico, detalle de anuladas o rechazos y descarga en CSV o PDF). Los reportes no cuentan movimientos ni facturas anulados y el de usuarios no incluye datos de autenticación.

Pantallas de la 016: `festivos.html` (Configuración › Festivos: los del año con su origen —Nager.Date o manual— y estado, «Sincronizar con Nager.Date», nuevo día manual y activar/desactivar) y, en el aviso «Pico y placa hoy», el mensaje «Festivo: sin pico y placa (Nombre)». En un festivo activo la entrada no se rechaza por pico y placa y el reporte de restringidos de ese día queda vacío (HU-68). El esquema pasa a **2.3.0** (tabla `festivo`); para una BD existente se aplica `migrations/003_festivos.sql`. La semilla trae los festivos de 2026 y 2027 (funciona sin red) y el servidor sincroniza al iniciar y cada día el año actual (y el siguiente desde diciembre) si aún no tiene festivos de Nager.Date. Solo se envía el año a la API externa, nunca datos de usuarios.

El contrato completo de cada spec está en `specs/NNN-*/contracts/openapi.yaml`.

## Pruebas

- **Jest + Supertest** (`backend/tests/`): unitarias de funciones puras e integración por escenario de aceptación, nombradas `HU-xx Ey …`.
- **Postman + Newman** (`backend/docs/postman/`): una carpeta por spec, con caso de éxito y de error por endpoint (RNF-CAL-03).
- **Swagger UI y Thunder Client** (API de Tarifas, [`backend/docs/swagger-thunder.md`](backend/docs/swagger-thunder.md)): documentación interactiva en `http://localhost:3000/api-docs/tarifas/` y colección de Thunder Client (Run All: 6 peticiones, 16/16 pruebas); con capturas de los dos.
- **Interfaz** ([`frontend/docs/pruebas-ui.md`](frontend/docs/pruebas-ui.md)): cada pantalla con su rol y 13 escenarios de error, en escritorio y a 375 px, con capturas.

```bash
cd backend
npm test
npm run db:reset && npm run dev   # en otra terminal:
npm run test:api
```

## Estructura

```
.specify/                    # spec-kit: constitución, plantillas y scripts
specs/NNN-modulo/            # spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md, tasks.md
docs/                        # SRS, historias de usuario, diseño PARKO, prompts
backend/
  src/index.js               # punto de entrada (servidor, tareas programadas, apagado ordenado)
  src/config/                # app.js, database.js, env.js, tareas.js
  src/routes/ · controllers/ # <recurso>.routes.js (+ index.js en /api/v1) · <recurso>.controller.js
  src/services/              # <recurso>.service.js · reglas/<modulo>.reglas.js (funciones puras)
  src/models/                # <entidad>.model.js: clase de la entidad + SQL (único lugar con SQL)
  src/middleware/ · utils/   # auth, authorize, validate, upload… · validadores/ (zod), errores, respuesta, pdf, csv
  database/                  # schema.sql, seed.sql, CAMBIOS.md, reset.js
  docs/postman/              # colección y entorno de Newman (generada desde casos/*.js)
  tests/{unit, integration, setup}
frontend/                    # ver frontend/README.md
  src/{atoms, molecules, organisms, templates}/<nombre>/   # Atomic Design: <nombre>.html (vitrina) · .css · .js
  src/pages/                 # nivel PÁGINA: <pagina>.html + <pagina>.js (único nivel que llama a services/)
  src/{services, utils}/, src/config.js, src/vitrina.html
  assets/                    # css (tokens, base, estilos), sprite de íconos, favicon, img
  docs/                      # pruebas de interfaz (pruebas-ui.md + capturas)
  README.md, CAMBIOS.md
herramientas/                # generadores y verificadores del frontend (tiempo de desarrollo)
```

Capas del backend: `routes → controllers → services → models`. El SQL vive solo en los models y las reglas de negocio en los services; el controller nunca importa models (candado en `backend/eslint.config.js`, constitución v1.1.0).

## Flujo de trabajo (spec-kit + Gitflow)

1. Rama `NNN-modulo` creada desde `develop`.
2. `/speckit-specify` → `/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`, con un commit por paso.
3. PR `NNN-modulo` → `develop`, revisado.
4. Al final: `release/X.Y.Z` → `main`, el tag `vX.Y.Z` y `main` de vuelta a `develop`. Hechos: `v1.0.0` (2026-11-28) y `v1.0.1` (2026-12-06); ver `CHANGELOG.md`.

Formato de los commits: `feat(<modulo>): <descripción> [HU-xx][RF-XXX-yy]`.

## Seguridad y datos personales

- Contraseñas con bcrypt (costo 10); nunca se devuelven ni se guardan en la bitácora.
- JWT Bearer de 8 h con sesión revocable por `jti`; los usuarios inactivos no pueden iniciar sesión.
- Permiso verificado en el servidor en cada endpoint (403 aunque la opción esté oculta); validación zod; SQL parametrizado; `helmet`; límite de intentos de login.
- Bitácora de cambios en la misma transacción (RNF-SEG-07).
- Ley 1581 de 2012: autorización de tratamiento de datos obligatoria en usuarios.

## Fuera de alcance

Facturación electrónica DIAN, pasarela de pagos, motor OCR de placas y control de hardware (barreras). Ver SRS §1.4.

## Herramientas de desarrollo

Corren en Node, desde la raíz del repo; el navegador recibe solo los `.html` estáticos que producen. Detalle en [`frontend/README.md`](frontend/README.md#cómo-se-generan-las-páginas-y-las-vitrinas).

- `node herramientas/armar-paginas.js "$(pwd)/frontend"`: vuelve a escribir `frontend/src/pages/*.html` con el marco común (encabezado, navbar, pie, diálogos). Cada spec agrega su `paginas-NNN.js`.
- `node herramientas/armar-vitrinas.js "$(pwd)/frontend"`: escribe la vitrina de cada componente y el índice `frontend/src/vitrina.html`.
- `node herramientas/verificar-front.js "$(pwd)/frontend"`: comprueba imports y exports, ids de cada página, recursos y la estructura de los componentes.
- `node herramientas/recorrido-ui.js http://localhost:3000 frontend/docs/pruebas-ui` y `node herramientas/informe-pruebas-ui.js`: recorrido de la interfaz en Edge y su informe.
