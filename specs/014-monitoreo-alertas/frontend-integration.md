# Integración con el frontend — 014-monitoreo-alertas

## 1. Inventario

| Pantalla (SRS B.2) | Página | Vista (página) | Servicio → endpoint |
|---|---|---|---|
| Barra superior › Alertas y Notificaciones | todas las internas | `views/campanas.view.js` | `listarAlertas`, `marcarAlertaLeida`, `misNotificaciones`, `marcarNotificacionLeida` |
| Alertas (bandeja del Administrador) | `alertas.html` | `views/alertas.view.js` | `listarAlertas`, `marcarAlertaLeida` |
| Panel › Notificaciones | `notificaciones.html` | `views/notificaciones.view.js` | `misNotificaciones`, `marcarNotificacionLeida` |
| Movimientos › Registrar entrada/salida (placa precargada) | `movimientos.html` | `views/movimientos.view.js` | `lecturasPendientes`, `descartarLectura` |

## 2. Componentes por nivel (Atomic Design)

| Nivel | Componente | Clase CSS | Uso |
|---|---|---|---|
| Organismo | `organismos/campana.js` · `conectarCampana(raiz, { cargar, abrir, verTodas })` (nuevo) | `organism-notification-bell` (maqueta) | contador de no leídas, panel con las 5 más recientes, marcar y abrir |
| Molécula | `moleculas/consulta-periodica.js` (existente) | — | refresco del contador (60 s) y de la lectura pendiente (5 s) |
| Molécula | `moleculas/aviso.js`, `alerta.js` (existentes) | — | lectura dudosa |
| Organismo | `organismos/tabla-datos.js` (existente) | — | bandejas |
| Página | las vistas de arriba | — | las únicas que llaman a `services/` |

## 3. Reglas de la interfaz

- Las dos campanas están en el encabezado de todas las páginas internas y se ocultan sin `alertas.ver` o `notificaciones.ver`. El número de no leídas tiene `aria-label` («3 alertas sin leer»); el panel se abre con el botón y se cierra con Esc.
- Una alerta abre su `enlace` y queda leída; una notificación queda leída al abrirla.
- Movimientos muestra, para la puerta elegida, la lectura pendiente más reciente con su confianza: «Usar placa» la copia en la entrada (o en la búsqueda de salida); si es dudosa, el aviso pide revisarla y la casilla «Confirmo la placa leída» es obligatoria si no se corrige; «Descartar» la quita.
- Menú: «Alertas» con `alertas.ver` (Configuración no; va en la barra) y «Notificaciones» con `notificaciones.ver`.

## 4. Errores

- `LECTURA_POR_CONFIRMAR`, `LECTURA_NO_PENDIENTE` → alerta del formulario de entrada o salida;
- `NOTIFICACION_NO_ENCONTRADA`, `ALERTA_NO_ENCONTRADA` → aviso.

## 5. Checklist por historia

| HU | Pantalla | Estados | Prueba manual |
|---|---|---|---|
| HU-59 | movimientos | dudosa, otra puerta | usar y descartar una lectura |
| HU-60 | campana, alertas | sin alertas | abrir la de una incidencia |
| HU-61 | (correo) | correo caído | — (se prueba con Jest) |
| HU-62 | campana, notificaciones | sin notificaciones | marcar como leída |
