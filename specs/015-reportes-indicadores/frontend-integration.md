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
| Molécula | `moleculas/pestanas.js` (existente) | `molecule-level-tabs` | Operativos · Ocupación y uso · Financiero |
| Molécula | `moleculas/mapa-calor.js` · `ponerMapaCalor(raiz, calor)` (nuevo) | `organism-heatmap` (maqueta) | horas pico 7 × 24 |
| Organismo | `organismos/tabla-reporte.js` · `pintarReporte(raiz, reporte)` (nuevo) | `organism-log-table` | encabezados y filas según las columnas del reporte (desde `<template>`) |
| Página | las vistas de arriba | — | las únicas que llaman a `services/` |

## 3. Reglas de la interfaz

- Cada pestaña tiene su selector de reporte y sus filtros (rango o fecha); «Generar» muestra la tabla y el resumen; «CSV» y «PDF» descargan el archivo (solo con `reportes.exportar`).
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
