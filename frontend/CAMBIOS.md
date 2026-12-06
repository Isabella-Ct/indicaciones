# Registro de cambios del frontend

Historial de cambios de la interfaz (`frontend/`), spec por spec. El registro general del proyecto está en [`../CHANGELOG.md`](../CHANGELOG.md) y el del esquema de base de datos en [`../backend/database/CAMBIOS.md`](../backend/database/CAMBIOS.md).

El frontend es HTML, CSS y JavaScript vanilla (módulos ES nativos, sin frameworks ni bundler) con Atomic Design. Consume el backend real por `fetch` a través de un único cliente (`src/services/api.js`) y los servicios de `src/services/`. Nada se construye con JavaScript: el marcado está escrito en cada página y lo repetitivo se clona desde un `<template>` (`src/utils/plantillas.js`). La URL de la API está en `src/config.js` (ver `.env.example`).


## [1.0.1] — 2026-12-06

Ajuste a la rúbrica de entrega del frontend. Las pantallas y el comportamiento siguen iguales: se compararon los estilos calculados de las 47 pantallas antes y después, y solo cambiaron los arreglos que se listan abajo.

### Cambiado

- **Estructura Atomic Design de la rúbrica:** cada componente vive en `src/{atoms,molecules,organisms,templates}/<nombre>/` con su vitrina `.html`, su `.css` y, si tiene comportamiento, su `.js`. Las páginas pasan a `src/pages/` (`<pagina>.html` + `<pagina>.js`), el único `fetch` a `src/services/api.js` y la configuración a `src/config.js`. Los estilos globales (tokens, base y el índice de niveles) quedan en `assets/css/`.
- Los antiguos `css/atomos.css`, `moleculas.css`, `organismos.css` y `plantillas.css` se dividieron por componente. Cada nivel tiene un `index.css` que importa sus componentes en el orden original de la cascada.
- `consulta-periodica` pasa de molécula a `src/utils/`: no tiene marcado propio.
- Nuevo canal `src/utils/avisos.js`: la plantilla `app-layout` ya no importa un servicio para mostrar los avisos de la API.
- La regla ESLint de niveles (`no-restricted-imports`) ahora apunta a las carpetas nuevas.
- Express sirve `src/pages` como raíz del sitio y solo publica `/src` y `/assets`. `docs/`, `README.md` y `CAMBIOS.md` no se sirven.

### Agregado

- **Vitrina de componentes** (`src/vitrina.html` y un `.html` por componente) con un ejemplo real tomado de las páginas y la lista de páginas que lo usan. La genera `herramientas/armar-vitrinas.js`.
- Componentes separados: `molecules/digit-picker`, `organisms/form` y `organisms/availability`.
- **Pruebas de interfaz** en [`docs/pruebas-ui.md`](docs/pruebas-ui.md): 48 pantallas por rol y 13 escenarios de error, en escritorio y a 375 px, con capturas. Las hacen `herramientas/recorrido-ui.js` y `herramientas/informe-pruebas-ui.js`.
- `README.md` del frontend. Este `CAMBIOS.md` pasa de la raíz del repo a `frontend/` y `.env.example` apunta a `src/config.js`.

- La franja de peligro bajo el encabezado se mueve (efecto *barber-pole*: animación de `background-position`). Se detiene si el sistema pide reducir el movimiento (`prefers-reduced-motion`).

### Corregido

- Permisos: el catálogo se desbordaba a lo ancho en escritorio (tablas de 3 columnas en grupos de 220 px). Ahora usa el modificador `organism-permission-picker-grid--catalogo`.

### Quitado

- 15 componentes que ninguna página usaba (restos de la maqueta y de la v1): `countdown`, `live-status`, `notification-item`, `user-picker`, `availability-widget`, `charge-modal`, `col-chart`, `contact-section`, `entry-modal`, `feature-grid`, `hbar-chart`, `hero`, `line-chart`, `movement-log`, `stacked-meter`.
- La lista de verificación de la v1 (`docs/verificacion-manual.md` y `docs/capturas/`). La reemplaza `docs/pruebas-ui.md`.

## Integración del refactor del backend — 2026-12-05 (sin versión propia)

- **Backend:** se integró `refactor/estructura-capas` a `develop` y `main`: el backend pasó de `src/modules/<modulo>/` a capas `routes → controllers → services → models`. No cambia la API ni el contrato con el frontend (`/api/v1`, sobre `{ ok, data, meta, error }`); las 660 pruebas del backend pasan.
- **Frontend:** sin cambios de código ni de estructura de carpetas.
- **Documentación:** se agregan este `CAMBIOS.md` (antes en la raíz del repo) y `frontend/.env.example`.

## [1.0.0] — 2026-11-28

> Rutas de esa versión: `js/views/`, `js/components/{atomos,moleculas,organismos,plantillas}/`, `js/api/http.js` y `css/`. En la 1.0.1 pasaron a `src/` (ver arriba).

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

[1.0.1]: https://github.com/Isabella-Ct/indicaciones/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Isabella-Ct/indicaciones/releases/tag/v1.0.0
