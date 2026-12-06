# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico. La versión anterior (PARKO v1, trazabilidad `REQ-`) está en el tag `v0.9.0-legado`.

## [1.0.1] — 2026-12-06

Ajuste a las rúbricas de entrega: backend por capas y frontend con la estructura Atomic Design de la rúbrica. La API (`/api/v1`, sobre `{ ok, data, meta, error }`) y el esquema de base de datos (`2.3.0`) no cambian.

### Cambiado

- **Backend por capas** (`refactor/estructura-capas`): de `src/modules/<modulo>/` a `routes → controllers → services → models`, con punto de entrada `src/index.js` y candados de ESLint entre capas (constitución v1.1.0). Escenarios de error E01–E10 por módulo (660 pruebas).
- **Frontend** con la estructura de la rúbrica: `frontend/src/{atoms,molecules,organisms,templates}/<nombre>/` (vitrina `.html`, `.css` y `.js`), `src/pages`, `src/services/api.js` y `src/config.js`; vitrina de componentes en `/src/vitrina.html`. Detalle en [`frontend/CAMBIOS.md`](frontend/CAMBIOS.md).
- Express publica solo las páginas, `/src` y `/assets` del frontend.

### Agregado

- Pruebas de interfaz en [`frontend/docs/pruebas-ui.md`](frontend/docs/pruebas-ui.md): 48 pantallas por rol y 13 escenarios de error, en escritorio y a 375 px, con capturas.
- `frontend/README.md`, `frontend/CAMBIOS.md` y `frontend/.env.example`.
- Franja de peligro animada (efecto *barber-pole*).

### Corregido

- El catálogo de Permisos se desbordaba a lo ancho en escritorio.
- Cerradas las tareas de prueba en navegador de las specs 001–003 (T054, T037, T024).

## [1.0.0] — 2026-11-28

Primera versión del Sistema de Gestión de Parqueadero (Parking Lot ABC), rehecho con Spec-Driven Development (GitHub spec-kit) según el SRS v2.0 y las historias de usuario. Cada spec se desarrolló en su rama y se integró a `develop` por PR (#1–#16).

### Agregado

| Spec | Módulo | HU | PR |
|---|---|---|---|
| `001-roles-permisos` | Roles y permisos, fundación del backend (sobre `{ ok, data, meta, error }`, JWT Bearer, bitácora) | HU-01..HU-06 | #1 |
| `002-gestion-usuarios` | Usuarios, foto, mis datos y avisos al administrador | HU-07..HU-11 | #2 |
| `003-gestion-acceso` | Bloqueo por intentos, cambio de contraseña, autorregistro, recuperación y cierre de sesión | HU-12..HU-16 | #3 |
| `004-parqueaderos-celdas` | Parqueaderos, puertas, celdas, mapa por piso y disponibilidad pública | HU-17..HU-24 | #4 |
| `005-vehiculos` | Vehículos, propietario con historial y «Mis vehículos» (esquema 2.1.0) | HU-25..HU-28 | #5 |
| `006-pico-y-placa` | Tabla semanal, superposición, aviso de hoy y evaluación de placas | HU-29, HU-30 | #6 |
| `007-control-ingreso-salida` | Entradas con ticket, salidas con tiempo de estadía, vehículos dentro y anulación (esquema 2.2.0) | HU-31..HU-35 | #7 |
| `008-tarifas` | Tarifas por tipo de vehículo y cliente, con consulta pública | HU-36..HU-38 | #8 |
| `009-facturacion-pagos` | Liquidación, pago con factura numerada y PDF, anulación, consultas y caja | HU-39..HU-44 | #9 |
| `010-membresias` | Planes, suscripción, renovación, cancelación, vencimiento diario y «Mi membresía» | HU-45..HU-48 | #10 |
| `011-descuentos` | Descuentos por porcentaje o valor fijo en la liquidación | HU-49..HU-51 | #11 |
| `012-reservas` | Reservar, cancelar, reservas del día y entrada con reserva | HU-52..HU-55 | #12 |
| `013-incidencias` | Registro con evidencia, seguimiento y cierre | HU-56..HU-58 | #13 |
| `014-monitoreo-alertas` | Lecturas de placa, alertas, notificaciones con reintentos y bandejas | HU-59..HU-62 | #14 |
| `015-reportes-indicadores` | Reportes con CSV/PDF y tablero de indicadores | HU-63..HU-66 | #15 |
| `016-festivos-pico-placa` | API externa Nager.Date: festivos sin pico y placa (esquema 2.3.0) | HU-67..HU-69 | #16 |

- Frontend en HTML, CSS y JavaScript vanilla con Atomic Design y el estilo visual PARKO.
- Pruebas Jest + Supertest por escenario de aceptación y colección Postman/Newman con caso de éxito y de error por endpoint.

### Base de datos

- Esquema `2.3.0` (`backend/database/schema.sql`), con migraciones `001`–`003` para bases existentes. Detalle en `backend/database/CAMBIOS.md`.

### Fuera de alcance

- Facturación electrónica DIAN, pasarela de pagos, motor OCR de placas y control de hardware (SRS §1.4).

[1.0.1]: https://github.com/Isabella-Ct/indicaciones/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Isabella-Ct/indicaciones/releases/tag/v1.0.0
