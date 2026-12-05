# CAMBIOS — Frontend de PARKO (Parking Lot ABC)

Historial de cambios del frontend (`frontend/`), spec por spec. El registro general del proyecto está en [CHANGELOG.md](CHANGELOG.md) y el del esquema de base de datos en [backend/database/CAMBIOS.md](backend/database/CAMBIOS.md).

El frontend es HTML, CSS y JavaScript vanilla (módulos ES nativos, sin frameworks ni bundler) con Atomic Design. Consume el backend real por `fetch` a través de un único cliente (`js/api/http.js`) y los servicios de `js/services/`. Nada se construye con JavaScript: el marcado está escrito en cada página y lo repetitivo se clona desde un `<template>` (`js/utils/plantillas.js`). La URL de la API está en `js/config/config.js` (ver `frontend/.env.example`).

## [1.0.0] — 2026-11-28

Cada spec se desarrolló en su rama `NNN-modulo` desde `develop` y se integró por PR (#1–#16). Cada una tiene su `frontend-integration.md` en `specs/NNN-modulo/` con el inventario de pantallas, componentes y errores.

| Spec | Páginas agregadas | Servicios |
|---|---|---|
| `001-roles-permisos` | `roles.html`, `rol-detalle.html`, `permisos.html`, `sin-acceso.html`, `404.html`, `error.html` | `roles` |
| `002-gestion-usuarios` | `usuarios.html`, `usuario-detalle.html`, `mi-perfil.html` | `usuarios` |
| `003-gestion-acceso` | `login.html`, `registro.html`, `recuperar.html`, `restablecer.html`, `cambiar-contrasena.html` | `auth` |
| `004-parqueaderos-celdas` | `parqueaderos.html`, `parqueadero-detalle.html`, `celdas.html`, `disponibilidad.html`, `index.html` (pública) | `parqueaderos`, `celdas`, `disponibilidad` |
| `005-vehiculos` | `vehiculos.html`, `vehiculo-detalle.html`, `mis-vehiculos.html` | `vehiculos` |
| `006-pico-y-placa` | `pico-placa.html` | `restricciones` |
| `007-control-ingreso-salida` | `movimientos.html`, `ticket.html` | `movimientos`, `tickets` |
| `008-tarifas` | `tarifas.html` | `tarifas` |
| `009-facturacion-pagos` | `facturas.html`, `factura.html`, `caja.html`, `mis-facturas.html` | `facturas`, `caja` |
| `010-membresias` | `membresias.html`, `planes.html`, `mi-membresia.html` | `membresias` |
| `011-descuentos` | `descuentos.html` | `descuentos` |
| `012-reservas` | `reservas.html`, `mis-reservas.html` | `reservas` |
| `013-incidencias` | `incidencias.html`, `incidencia.html` | `incidencias` |
| `014-monitoreo-alertas` | `alertas.html`, `notificaciones.html` | `alertas`, `notificaciones`, `lecturas` (esta última se usa desde `movimientos.html`) |
| `015-reportes-indicadores` | `reportes.html`, `tablero.html` | `reportes` |
| `016-festivos-pico-placa` | `festivos.html` (API externa Nager.Date) | `festivos` |

Totales de la versión: 43 páginas HTML, 42 vistas (`js/views/`), 22 servicios y 35 componentes de Atomic Design (5 átomos, 17 moléculas, 12 organismos y 1 plantilla).

### Reglas del frontend que se mantienen en todas las specs

- Sin `innerHTML`, `createElement` ni HTML armado en cadenas de texto; solo `textContent`, atributos y clases (`hidden`, `aria-*`) sobre marcado ya escrito, y `cloneNode` de `<template>`.
- Los componentes de cada nivel solo importan niveles inferiores y ninguno llama a la API (lo exige ESLint). Las vistas son el nivel página y las únicas que invocan a `services/`.
- Token JWT en `sessionStorage` (se borra al cerrar la pestaña), enviado como `Authorization: Bearer`. Un 401 lleva a `login.html?vencida=1` y un 403 muestra un aviso.
- Cada pantalla de datos tiene bloques de cargando, vacío y error ya escritos en su HTML.
- Errores de la API (`error.details`) pintados junto a cada campo con la molécula `campo.js`.
- Estilo visual PARKO (esquinas rectas, sin sombras), responsive desde 375 px.

## [Sin versión] — 2026-12-05

- **Backend:** se integró `refactor/estructura-capas` a `develop` y `main`: el backend pasó de `src/modules/<modulo>/` a capas `routes → controllers → services → models`. No cambia la API ni el contrato con el frontend (`/api/v1`, sobre `{ ok, data, meta, error }`); las 660 pruebas del backend pasan.
- **Frontend:** sin cambios de código ni de estructura de carpetas.
- **Documentación:** se agrega este `CAMBIOS.md` y `frontend/.env.example`.

## Pendiente conocido

- Prueba manual en navegador (escritorio y 375 px) de las specs `001`, `002` y `003` (tareas T054, T037 y T024 de sus `tasks.md`).
