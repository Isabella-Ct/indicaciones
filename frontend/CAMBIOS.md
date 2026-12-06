# Registro de cambios del frontend

Cambios de la interfaz (`frontend/`). El registro general del proyecto está en [`../CHANGELOG.md`](../CHANGELOG.md) y el de la base de datos en [`../backend/database/CAMBIOS.md`](../backend/database/CAMBIOS.md).

## [1.0.1] — 2026-12-05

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
- `README.md` y este `CAMBIOS.md` del frontend.

- La franja de peligro bajo el encabezado se mueve (efecto *barber-pole*: animación de `background-position`). Se detiene si el sistema pide reducir el movimiento (`prefers-reduced-motion`).

### Corregido

- Permisos: el catálogo se desbordaba a lo ancho en escritorio (tablas de 3 columnas en grupos de 220 px). Ahora usa el modificador `organism-permission-picker-grid--catalogo`.

### Quitado

- 15 componentes que ninguna página usaba (restos de la maqueta y de la v1): `countdown`, `live-status`, `notification-item`, `user-picker`, `availability-widget`, `charge-modal`, `col-chart`, `contact-section`, `entry-modal`, `feature-grid`, `hbar-chart`, `hero`, `line-chart`, `movement-log`, `stacked-meter`.
- La lista de verificación de la v1 (`docs/verificacion-manual.md` y `docs/capturas/`). La reemplaza `docs/pruebas-ui.md`.

## [1.0.0] — 2026-11-28

Primera versión con Spec-Driven Development. Una o más pantallas por spec, todas contra la API real:

| Spec | Pantallas |
|---|---|
| 001 Roles y permisos | `roles`, `rol-detalle`, `permisos`, más `login`, `index`, `404`, `error` y `sin-acceso` de la fundación |
| 002 Usuarios | `usuarios`, `usuario-detalle`, `mi-perfil` |
| 003 Acceso | `cambiar-contrasena`, `registro`, `recuperar`, `restablecer` |
| 004 Parqueaderos y celdas | `parqueaderos`, `parqueadero-detalle`, `celdas` (mapa por piso), `disponibilidad` |
| 005 Vehículos | `vehiculos`, `vehiculo-detalle`, `mis-vehiculos` |
| 006 Pico y placa | `pico-placa` (tabla semanal y aviso de hoy) |
| 007 Ingreso y salida | `movimientos`, `ticket` |
| 008 Tarifas | `tarifas` |
| 009 Facturación y pagos | `facturas`, `factura`, `caja`, `mis-facturas` |
| 010 Membresías | `planes`, `membresias`, `mi-membresia` |
| 011 Descuentos | `descuentos` |
| 012 Reservas | `reservas`, `mis-reservas` |
| 013 Incidencias | `incidencias`, `incidencia` |
| 014 Monitoreo y alertas | `alertas`, `notificaciones` y las campanas del encabezado |
| 015 Reportes e indicadores | `reportes`, `tablero` |
| 016 Festivos (Nager.Date) | `festivos` |

- HTML ya maquetado en cada página, listas clonadas de `<template>` y JavaScript que solo rellena textos y alterna estados. ESLint prohíbe `innerHTML`.
- Sesión con JWT en `sessionStorage`: 401 vuelve al login, 403 muestra un aviso, cerrar sesión revoca el token.
- Estilo visual PARKO (plano industrial), responsive desde 360 px.

[1.0.1]: https://github.com/Isabella-Ct/indicaciones/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Isabella-Ct/indicaciones/releases/tag/v1.0.0
