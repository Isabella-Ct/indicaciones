# PARKO · Frontend (Parking Lot ABC)

Interfaz web del Sistema de Gestión de Parqueadero: HTML, CSS y JavaScript **vanilla** (módulos ES nativos), **sin frameworks, sin bundler y sin datos de prueba quemados**. Consume la API REST real del backend (`/api/v1`) con `fetch` y sigue el sistema de diseño **PARKO** (estilo plano industrial). Está organizada con **Atomic Design**.

- 43 páginas (las 16 specs), 15 átomos, 26 moléculas, 20 organismos y 4 plantillas.
- Pruebas de interfaz: [`docs/pruebas-ui.md`](docs/pruebas-ui.md) (cada pantalla con su rol, éxito y error, en escritorio y a 375 px, con capturas).
- Historial de cambios: [`CAMBIOS.md`](CAMBIOS.md).

## Cómo abrirlo

El backend sirve el frontend en el mismo origen, así que no hace falta instalar nada aparte:

```bash
cd backend
npm install
npm run db:reset      # crea la BD con la semilla
npm run dev           # http://localhost:3000
```

- Página pública: `http://localhost:3000/`
- Inicio de sesión: `http://localhost:3000/login.html` (usuarios de prueba en el [README principal](../README.md#usuarios-de-prueba))
- **Vitrina de componentes:** `http://localhost:3000/src/vitrina.html`

En Windows, si PowerShell bloquea `npm` («la ejecución de scripts está deshabilitada»), use `npm.cmd run dev` o abra la terminal *Símbolo del sistema*.

## Configuración (URL del backend)

El frontend no lee variables de entorno: el navegador no puede leerlas sin un bundler. [`.env.example`](.env.example) documenta los valores, y la URL del backend vive en [`src/config.js`](src/config.js):

```js
export const API_BASE = '/api/v1';       // mismo origen (Express sirve el frontend)
export const TIEMPO_ESPERA_MS = 15000;   // tiempo máximo de cada petición
```

Para servir el frontend desde otro origen, cambie `API_BASE` por la URL completa (por ejemplo `https://api.midominio.com/api/v1`) y ponga ese origen en `CORS_ORIGIN` del `backend/.env`.

## Estructura (Atomic Design)

```
frontend/
├── src/
│   ├── atoms/<nombre>/          # <nombre>.html (vitrina) · <nombre>.css · <nombre>.js (si tiene comportamiento)
│   ├── molecules/<nombre>/      # combinan átomos
│   ├── organisms/<nombre>/      # secciones completas (tablas, modales, mapa de celdas, navbar…)
│   ├── templates/<nombre>/      # esqueletos de página: app-layout, auth-layout, public-layout, ticket-sheet
│   ├── pages/                   # nivel PÁGINA: <pagina>.html (marcado completo) + <pagina>.js (eventos y datos)
│   │   └── comun/               # código compartido por las páginas (campanas del encabezado)
│   ├── services/                # api.js (único fetch) + un servicio por módulo de la API
│   ├── utils/                   # sesión, formato (COP, fechas), placas, clonado de <template>, avisos
│   ├── config.js                # URL de la API, rutas y menú por permiso
│   └── vitrina.html             # índice de todos los componentes
├── assets/
│   ├── css/                     # tokens.css (diseño PARKO), base.css, estilos.css (importa los 4 niveles), vitrina.css
│   ├── icons.svg                # sprite de íconos propio
│   ├── favicon.svg
│   └── img/
├── docs/                        # pruebas de interfaz (pruebas-ui.md + capturas)
├── .env.example                 # documenta la configuración de src/config.js (sin secretos)
├── README.md
└── CAMBIOS.md
```

### Reglas de los niveles

| Nivel | Qué es | Puede usar | No puede |
|---|---|---|---|
| Átomo | Botón, input, placa, chip de estado, ícono… | tokens | importar otros niveles |
| Molécula | Campo (label + input + error), KPI, paginación, buscador… | átomos | organismos, plantillas, páginas |
| Organismo | Tabla de datos, modal, mapa de celdas, navbar, ticket… | átomos y moléculas | plantillas, páginas |
| Plantilla | Marco de la app (encabezado, navbar, franja, pie) | niveles inferiores | páginas |
| Página | Compone una plantilla con organismos y **es la única que llama a `services/`** | todo | — |

**ESLint lo exige** (`backend/eslint.config.js`, regla `no-restricted-imports`): un componente que importe un nivel superior o un servicio no pasa `npm run lint`.

### Cómo se pinta la pantalla (regla central: nada de HTML armado en JS)

1. **Todo el marcado existe en HTML.** Cada `src/pages/<pagina>.html` trae escrito su marco, sus organismos, moléculas y átomos, y los estados de *cargando*, *vacío* y *error* (ocultos con la clase `hidden`).
2. **Las listas se clonan de un `<template>`** de la misma página con `content.cloneNode(true)` (`utils/plantillas.js`, función `clonar`). Así se pintan filas de tablas, celdas del mapa, opciones de `<select>` y notificaciones.
3. **JavaScript solo rellena y alterna:** `textContent`, `value`, `src`, `href`, clases de estado (`hidden`, `is-active`, `is-selected`) y atributos `aria-*`. ESLint prohíbe `innerHTML`, `outerHTML` e `insertAdjacentHTML`.
4. **Datos reales:** los datos vienen siempre de la API. No hay arreglos de ejemplo en el HTML ni en el JS.

### Cómo se generan las páginas y las vitrinas

Las 43 páginas comparten encabezado, navbar, franja de peligro, pie y diálogos. Para no copiar ese marcado a mano en cada archivo, se escriben con un **generador que corre en Node, en tiempo de desarrollo**. El resultado son archivos `.html` estáticos que se versionan en el repositorio. El navegador recibe HTML ya maquetado y nunca ejecuta el generador.

| Herramienta (desde la raíz del repo) | Qué hace |
|---|---|
| `node herramientas/armar-paginas.js "$(pwd)/frontend"` | Escribe `src/pages/*.html` con el marco común. Cada spec agrega su `herramientas/paginas-NNN.js`. |
| `node herramientas/armar-vitrinas.js "$(pwd)/frontend"` | Escribe la vitrina `.html` de cada componente con un **ejemplo real tomado de las páginas**, la lista de páginas que lo usan y el índice `src/vitrina.html`. |
| `node herramientas/verificar-front.js "$(pwd)/frontend"` | Comprueba imports y exports, los ids que usa cada página, los recursos que cargan los HTML y que cada componente tenga su vitrina y su `.css` o `.js`. |
| `node herramientas/recorrido-ui.js http://localhost:3000 frontend/docs/pruebas-ui` | Recorre todas las pantallas y los escenarios de error en Edge sin ventana y guarda capturas y resultados. |
| `node herramientas/informe-pruebas-ui.js` | Escribe `docs/pruebas-ui.md` a partir de esos resultados. |

## Integración con la API

- **Un solo punto de `fetch`:** [`src/services/api.js`](src/services/api.js). Lee el sobre `{ ok, data, meta, error }`, corta cada petición a los `TIEMPO_ESPERA_MS` (con `AbortController`) y convierte los errores de red en un mensaje legible.
- **Servicios por módulo** (`src/services/<modulo>.service.js`): una función por endpoint del Apéndice B.1 del SRS. Las páginas solo llaman a estos servicios.
- **Estados:** cada listado tiene *cargando* (`atom-spinner`), *vacío* (`molecule-empty-state`) y *error* (`molecule-alert--error`) ya maquetados. Los errores 422 se muestran bajo cada campo (`molecule-field-error`). Los demás (409 por regla de negocio, 404, 5xx, red caída) se muestran en la alerta del formulario o en un aviso (`molecule-toast`) con el mensaje del servidor.

## Autenticación y sesión

- Login con tipo y número de documento + contraseña (`login.html`). El JWT se guarda en `sessionStorage` (se borra al cerrar la pestaña). Nunca se imprime en la consola ni va en la URL.
- `services/api.js` envía `Authorization: Bearer <token>` en cada petición protegida.
- **401** (token vencido o revocado): se borra la sesión y se vuelve a `login.html?vencida=1` con el aviso «Su sesión venció».
- **403**: aviso con el mensaje del servidor. Las páginas que no son del rol no aparecen en la navbar y, si se abren por URL, llevan al inicio del rol.
- **Cerrar sesión** (menú de usuario): revoca el token en el servidor (`POST /auth/logout`) y borra la sesión local.
- Primer ingreso con contraseña temporal: obliga a pasar por `cambiar-contrasena.html`.

## Calidad

```bash
cd backend
npm run lint                                         # ESLint (backend + frontend/src), incluye las reglas de Atomic Design
npm run format                                       # Prettier
cd .. && node herramientas/verificar-front.js "$(pwd)/frontend"
```

Accesibilidad: labels asociados, foco visible, `aria-live` en alertas y avisos, `aria-modal` en diálogos (se cierran con Esc y devuelven el foco), `role="tablist"` en pestañas. Responsive desde 360 px, con cortes en 1180 px y 760 px. El mapa y las tablas hacen scroll dentro de su contenedor.
