# Integración con el frontend — 016-festivos-pico-placa

## 1. Inventario

| Pantalla | Página | Vista (página) | Servicio → endpoint |
|---|---|---|---|
| Configuración › Pico y placa › Festivos `[Propuesta]` | `festivos.html` | `views/festivos.view.js` | `listarFestivos`, `crearFestivo`, `cambiarEstadoFestivo`, `sincronizarFestivos` |
| Aviso «Pico y placa hoy» (Celdas, Disponibilidad, Movimientos, Mis vehículos) | las de la spec 006 | sus vistas | `restriccionHoy` (spec 006, ahora con `festivo`) |

Servicio: `js/services/festivos.service.js`.

## 2. Componentes por nivel (Atomic Design)

| Nivel | Componente | Clase CSS | Uso |
|---|---|---|---|
| Átomo | `atomos/chip-estado.js` · `ponerChipActivo` (existente) | `atom-status-chip` | activo / inactivo |
| Molécula | `moleculas/aviso-pico-placa.js` (ampliada) | `molecule-pico-placa` | «Festivo: sin pico y placa (nombre)» |
| Organismo | `organismos/tabla-datos.js`, `modal.js` (existentes) | — | listado, formulario y confirmación |
| Página | `views/festivos.view.js` | — | la única que llama a `services/festivos.service.js` |

## 3. Reglas de la interfaz

- Selector de año (el actual por defecto); «Sincronizar con Nager.Date» (con `restricciones.crear`) muestra cuántos se agregaron y actualizaron, o el error de la API externa (no disponible, tiempo agotado o respuesta inválida) sin cambiar la tabla.
- «Agregar día» abre un formulario con fecha y nombre; desactivar pide confirmación.
- Menú: «Festivos» en Configuración con `restricciones.crear` (como «Pico y placa»).

## 4. Errores

- `VALIDACION` → junto al campo; `FESTIVO_DUPLICADO` → alerta del formulario; 502/503/504 → aviso con el mensaje.

## 5. Checklist por historia

| HU | Pantalla | Estados | Prueba manual |
|---|---|---|---|
| HU-67 | festivos | sin red | sincronizar un año |
| HU-68 | celdas, movimientos | festivo | aviso del día |
| HU-69 | festivos | duplicado | agregar y desactivar |
