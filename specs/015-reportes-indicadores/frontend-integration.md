# Integración con el frontend — 015-reportes-indicadores

## 1. Inventario

| Pantalla (SRS B.2) | Página | Vista (página) | Servicio → endpoint |
|---|---|---|---|
| Reportes › Operativos, Ocupación y uso, Financiero | `reportes.html` | `views/reportes.view.js` | `generarReporte(nombre, filtros)`, `descargarReporte(nombre, filtros, formato)` |
| Inicio › Tablero del administrador | `tablero.html` | `views/tablero.view.js` | `obtenerIndicadores(periodo)` |

Servicio: `js/services/reportes.service.js`.

## 2. Componentes por nivel (Atomic Design)

| Nivel | Componente | Clase CSS | Uso |
|---|---|---|---|
| Molécula | `moleculas/kpi.js` (existente) | `molecule-kpi` | indicadores del tablero y resumen de los reportes |
| Molécula | `moleculas/mapa-calor.js` · `ponerMapaCalor(raiz, calor)` (nuevo) | `organism-heatmap` (maqueta) | horas pico 7 × 24 |
| Organismo | `organismos/tabla-reporte.js` · `pintarReporte(raiz, reporte)` (nuevo) | `organism-log-table` | encabezados y filas según las columnas del reporte (desde `<template>`) |
| Página | las vistas de arriba | — | las únicas que llaman a `services/` |

## 3. Reglas de la interfaz

- Un selector agrupado (Operativos · Ocupación y uso · Financiero) elige el reporte y muestra sus filtros (rango o fecha); «Generar» muestra el resumen, la tabla (y la tabla de calor o el detalle de anuladas o rechazos) y la paginación; «CSV» y «PDF» descargan el archivo con un enlace oculto de la página (solo con `reportes.exportar`). Se eligió el selector en lugar de pestañas: un solo formulario cubre los tres grupos.
- El tablero carga «Hoy» y cambia con el selector de periodo; los valores en pesos con `formatearCOP`.
- Menú: «Tablero» (`indicadores.ver`), primero para que sea el Inicio del Administrador; «Reportes» (`reportes.ver`).

## 4. Errores

- `VALIDACION` → junto al campo de fecha; `SIN_PERMISO` al exportar → aviso.

## 5. Checklist por historia

| HU | Pantalla | Estados | Prueba manual |
|---|---|---|---|
| HU-63 | reportes (Operativos) | sin datos | generar y exportar cada listado |
| HU-64 | reportes (Ocupación y uso) | rango largo | la tabla de calor |
| HU-65 | reportes (Financiero) | anuladas | totales y CSV |
| HU-66 | tablero | 0 sin datos | cambiar el periodo |
