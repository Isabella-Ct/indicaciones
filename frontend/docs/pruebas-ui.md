# PARKO · Pruebas de interfaz (frontend)

Recorrido de **cada pantalla con su rol**, en **escritorio (1366 px)** y **móvil (375 px)**, más los **escenarios de error**. Última ejecución: **2026-12-06**, sobre la semilla de `npm run db:reset` y los datos que deja `npm run test:api` (Newman).

**Resultado:** 122 revisiones, 0 fallas (48 pantallas × 2 anchos y 13 escenarios de error × 2 anchos).

## Cómo se hace

`herramientas/recorrido-ui.js` maneja Microsoft Edge sin ventana (Chrome DevTools Protocol). Inicia sesión por la API con cada rol, guarda la sesión en `sessionStorage` como lo hace el login, abre cada pantalla en los dos anchos, espera a que terminen las peticiones y revisa:

1. que la pantalla final sea la esperada (no hubo redirección inesperada);
2. que no haya excepciones de JavaScript ni respuestas de la API con error (4xx/5xx) en las pantallas de éxito;
3. que la página no se desborde a lo ancho (el mapa y las tablas hacen scroll dentro de su contenedor);
4. que no aparezcan los textos `undefined`, `NaN` ni `[object Object]`;
5. en los escenarios de error, que el usuario vea al menos un mensaje (error de campo, alerta o aviso);
6. y guarda una captura de pantalla de cada caso en [`pruebas-ui/capturas/`](pruebas-ui/capturas/).

Para repetirlo (con `npm run dev` corriendo):

```bash
cd backend && npm run db:reset && npm run test:api && cd ..
node herramientas/recorrido-ui.js http://localhost:3000 frontend/docs/pruebas-ui
node herramientas/informe-pruebas-ui.js   # vuelve a escribir este archivo
```

La prueba manual en el navegador (escritorio y 375 px, con las herramientas de desarrollo) puede seguir el mismo orden de esta lista.

Leyenda: ✅ sin observaciones · ❌ problema (ver detalle) · — no aplica.

## 1. Pantallas por rol (casos de éxito)

| Pantalla | Rol | Escritorio | 375 px | Capturas |
|---|---|:-:|:-:|---|
| Inicio (`index`) | Sin sesión | ✅ | ✅ | [escritorio](pruebas-ui/capturas/publico-index-escritorio.jpg) · [375 px](pruebas-ui/capturas/publico-index-movil.jpg) |
| Iniciar sesión (`login`) | Sin sesión | ✅ | ✅ | [escritorio](pruebas-ui/capturas/publico-login-escritorio.jpg) · [375 px](pruebas-ui/capturas/publico-login-movil.jpg) |
| Crear cuenta (`registro`) | Sin sesión | ✅ | ✅ | [escritorio](pruebas-ui/capturas/publico-registro-escritorio.jpg) · [375 px](pruebas-ui/capturas/publico-registro-movil.jpg) |
| Recuperar contraseña (`recuperar`) | Sin sesión | ✅ | ✅ | [escritorio](pruebas-ui/capturas/publico-recuperar-escritorio.jpg) · [375 px](pruebas-ui/capturas/publico-recuperar-movil.jpg) |
| Restablecer contraseña (`restablecer`) | Sin sesión | ✅ | ✅ | [escritorio](pruebas-ui/capturas/publico-restablecer-escritorio.jpg) · [375 px](pruebas-ui/capturas/publico-restablecer-movil.jpg) |
| Tablero (`tablero`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-tablero-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-tablero-movil.jpg) |
| Movimientos (`movimientos`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-movimientos-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-movimientos-movil.jpg) |
| Facturación (`facturas`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-facturas-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-facturas-movil.jpg) |
| Factura FV-000003 (`factura`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-factura-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-factura-movil.jpg) |
| Ticket T-000005 (`ticket`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-ticket-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-ticket-movil.jpg) |
| Caja (`caja`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-caja-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-caja-movil.jpg) |
| Celdas (`celdas`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-celdas-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-celdas-movil.jpg) |
| Vehículos (`vehiculos`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-vehiculos-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-vehiculos-movil.jpg) |
| Vehículo ABC123 (`vehiculo-detalle`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-vehiculo-detalle-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-vehiculo-detalle-movil.jpg) |
| Membresías (`membresias`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-membresias-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-membresias-movil.jpg) |
| Reservas (`reservas`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-reservas-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-reservas-movil.jpg) |
| Incidencias (`incidencias`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-incidencias-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-incidencias-movil.jpg) |
| Incidencia INC-000002 (`incidencia`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-incidencia-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-incidencia-movil.jpg) |
| Usuarios (`usuarios`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-usuarios-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-usuarios-movil.jpg) |
| Andrea Salcedo Ríos (`usuario-detalle`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-usuario-detalle-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-usuario-detalle-movil.jpg) |
| Parqueaderos (`parqueaderos`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-parqueaderos-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-parqueaderos-movil.jpg) |
| Parqueadero ABC (`parqueadero-detalle`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-parqueadero-detalle-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-parqueadero-detalle-movil.jpg) |
| Pico y placa (`pico-placa`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-pico-placa-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-pico-placa-movil.jpg) |
| Festivos (`festivos`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-festivos-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-festivos-movil.jpg) |
| Tarifas (`tarifas`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-tarifas-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-tarifas-movil.jpg) |
| Planes de membresía (`planes`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-planes-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-planes-movil.jpg) |
| Descuentos (`descuentos`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-descuentos-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-descuentos-movil.jpg) |
| Roles (`roles`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-roles-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-roles-movil.jpg) |
| Rol Operador (`rol-detalle`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-rol-detalle-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-rol-detalle-movil.jpg) |
| Permisos (`permisos`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-permisos-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-permisos-movil.jpg) |
| Reportes (`reportes`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-reportes-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-reportes-movil.jpg) |
| Alertas (`alertas`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-alertas-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-alertas-movil.jpg) |
| Notificaciones (`notificaciones`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-notificaciones-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-notificaciones-movil.jpg) |
| Mi perfil (`mi-perfil`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-mi-perfil-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-mi-perfil-movil.jpg) |
| Cambiar contraseña (`cambiar-contrasena`) | Administrador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/admin-cambiar-contrasena-escritorio.jpg) · [375 px](pruebas-ui/capturas/admin-cambiar-contrasena-movil.jpg) |
| Movimientos (`movimientos`) | Operador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/operador-movimientos-escritorio.jpg) · [375 px](pruebas-ui/capturas/operador-movimientos-movil.jpg) |
| Celdas (`celdas`) | Operador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/operador-celdas-escritorio.jpg) · [375 px](pruebas-ui/capturas/operador-celdas-movil.jpg) |
| Vehículos (`vehiculos`) | Operador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/operador-vehiculos-escritorio.jpg) · [375 px](pruebas-ui/capturas/operador-vehiculos-movil.jpg) |
| Reservas (`reservas`) | Operador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/operador-reservas-escritorio.jpg) · [375 px](pruebas-ui/capturas/operador-reservas-movil.jpg) |
| Descuentos (`descuentos`) | Operador | ✅ | ✅ | [escritorio](pruebas-ui/capturas/operador-descuentos-escritorio.jpg) · [375 px](pruebas-ui/capturas/operador-descuentos-movil.jpg) |
| Disponibilidad (`disponibilidad`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-disponibilidad-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-disponibilidad-movil.jpg) |
| Mis vehículos (`mis-vehiculos`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-mis-vehiculos-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-mis-vehiculos-movil.jpg) |
| Mis facturas (`mis-facturas`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-mis-facturas-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-mis-facturas-movil.jpg) |
| Mi membresía (`mi-membresia`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-mi-membresia-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-mi-membresia-movil.jpg) |
| Mis reservas (`mis-reservas`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-mis-reservas-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-mis-reservas-movil.jpg) |
| Tarifas (`tarifas`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-tarifas-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-tarifas-movil.jpg) |
| Notificaciones (`notificaciones`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-notificaciones-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-notificaciones-movil.jpg) |
| Mi perfil (`mi-perfil`) | Cliente | ✅ | ✅ | [escritorio](pruebas-ui/capturas/cliente-mi-perfil-escritorio.jpg) · [375 px](pruebas-ui/capturas/cliente-mi-perfil-movil.jpg) |

## 2. Escenarios de error

| Escenario | Qué se hace | Resultado esperado | Lo que vio el usuario | Escritorio | 375 px | Capturas |
|---|---|---|---|:-:|:-:|---|
| `login-credenciales-invalidas` | Iniciar sesión con una contraseña errada | Sigue en el login con un mensaje genérico (401, no dice qué dato falló) | **Iniciar sesión** · Documento o contraseña incorrectos. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-login-credenciales-invalidas-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-login-credenciales-invalidas-movil.jpg) |
| `login-campos-vacios` | Enviar el login sin datos | Errores bajo cada campo; no se llama a la API | **Iniciar sesión** · Ingrese un documento de 3 a 20 caracteres. · Ingrese la contraseña. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-login-campos-vacios-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-login-campos-vacios-movil.jpg) |
| `registro-campos-vacios` | Enviar el registro de cliente vacío | Errores bajo cada campo obligatorio; no se llama a la API | **Crear cuenta** · Ingrese de 5 a 20 dígitos (pasaporte: letras y dígitos). · Ingrese un nombre de 3 a 100 letras. · Ingrese un correo válido. · Ingrese 10 dígitos que empiecen por 3. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-registro-campos-vacios-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-registro-campos-vacios-movil.jpg) |
| `sesion-vencida-401` | Abrir el tablero con un token vencido | La API responde 401, se borra la sesión y vuelve al login con el aviso de sesión vencida | **Iniciar sesión** · Su sesión venció. Inicie sesión de nuevo. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-sesion-vencida-401-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-sesion-vencida-401-movil.jpg) |
| `sin-permiso-403-cliente-en-usuarios` | El cliente abre /usuarios.html | No ve la pantalla: se le lleva a su inicio (Disponibilidad); la API respondería 403 | **Disponibilidad** | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-sin-permiso-403-cliente-en-usuarios-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-sin-permiso-403-cliente-en-usuarios-movil.jpg) |
| `pagina-no-encontrada-404` | Abrir una ruta que no existe | Página 404 de PARKO con enlace de regreso, sin trazas | **Página no encontrada** | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-pagina-no-encontrada-404-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-pagina-no-encontrada-404-movil.jpg) |
| `usuarios-formulario-vacio` | Abrir «Nuevo» en usuarios y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Usuarios** · Ingrese de 5 a 20 dígitos (pasaporte: letras y dígitos). · Ingrese un nombre de 3 a 100 letras. · Ingrese un correo válido. · Ingrese 10 dígitos que empiecen por 3. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-usuarios-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-usuarios-formulario-vacio-movil.jpg) |
| `vehiculos-formulario-vacio` | Abrir «Nuevo» en vehiculos y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Vehículos** · Ingrese la placa. · El color debe tener entre 2 y 30 caracteres. · La marca debe tener entre 2 y 40 caracteres. · El modelo debe estar entre 1950 y 2027. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-vehiculos-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-vehiculos-formulario-vacio-movil.jpg) |
| `parqueaderos-formulario-vacio` | Abrir «Nuevo» en parqueaderos y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Parqueaderos** · El nombre debe tener al menos 3 caracteres. · Ingrese la dirección. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-parqueaderos-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-parqueaderos-formulario-vacio-movil.jpg) |
| `roles-formulario-vacio` | Abrir «Nuevo» en roles y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Roles** · El nombre debe tener entre 3 y 40 caracteres. · Seleccione al menos un permiso | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-roles-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-roles-formulario-vacio-movil.jpg) |
| `planes-formulario-vacio` | Abrir «Nuevo» en planes y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Planes de membresía** · El nombre debe tener entre 3 y 60 caracteres. · El valor debe ser mayor que 0. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-planes-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-planes-formulario-vacio-movil.jpg) |
| `descuentos-formulario-vacio` | Abrir «Nuevo» en descuentos y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Descuentos** · El nombre debe tener entre 3 y 60 caracteres. · Ingrese el valor. · Indique desde cuándo aplica. · Indique hasta cuándo aplica. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-descuentos-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-descuentos-formulario-vacio-movil.jpg) |
| `festivos-formulario-vacio` | Abrir «Nuevo» en festivos y guardar vacío | Errores bajo cada campo obligatorio; el diálogo sigue abierto y no se llama a la API | **Festivos** · Indique la fecha. · El nombre debe tener entre 3 y 80 caracteres. | ✅ | ✅ | [escritorio](pruebas-ui/capturas/error-festivos-formulario-vacio-escritorio.jpg) · [375 px](pruebas-ui/capturas/error-festivos-formulario-vacio-movil.jpg) |

## Otras verificaciones del frontend

| Verificación | Comando | Qué comprueba |
|---|---|---|
| Reglas de código y de Atomic Design | `cd backend && npm run lint` | ESLint: sin `innerHTML`/`outerHTML`/`insertAdjacentHTML`, sin `console`, y cada nivel importa solo niveles inferiores (los componentes no llaman a la API) |
| Estructura del frontend | `node herramientas/verificar-front.js "$(pwd)/frontend"` | Imports y exports, ids que usa cada página, recursos que cargan los HTML y que cada componente tenga su vitrina `.html` y su `.css` o `.js` |
| API que consume el frontend | `cd backend && npm run test:api` | Colección Postman/Newman de los 16 módulos |
| Vitrina de componentes | abrir `http://localhost:3000/src/vitrina.html` | Cada átomo, molécula, organismo y plantilla con un ejemplo real tomado de las páginas |
