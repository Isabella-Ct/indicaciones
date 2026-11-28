# Investigación — 015-reportes-indicadores

**Fecha**: 2026-11-28 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Precedencia: rúbrica → constitución → SRS v2.0 → HU → spec → `CLAUDE.md`. No hay tablas nuevas: los reportes son consultas de lectura sobre las tablas de las specs 002–013. Los permisos `reportes.ver`, `reportes.exportar` e `indicadores.ver` ya están en la semilla (Administrador; el Supervisor de turno tiene `reportes.ver` y el Auditor los tres).

---

## R-01 · Un módulo con una forma común de reporte

- **Decisión**: `modules/reportes/` (`/reportes/*`, `/indicadores`). Cada reporte del servicio devuelve `{ titulo, columnas: [{ clave, titulo }], filas, resumen?, meta? }`. El controlador responde JSON, o CSV (`utils/csv.js`, spec 002) o PDF (`reportes.pdf.js`, tabla A4 horizontal con pdfkit) según `formato`. Así cada reporte se escribe una vez y se exporta igual.
- `reportes.reglas.js`: rangos de fechas (`desde`/`hasta` → instantes de Bogotá), periodos del tablero, la tabla de calor y el resumen de ingresos (funciones puras con pruebas unitarias).

## R-02 · Acceso y exportación (RF-REP-05, RN-30)

- **Decisión**: `authorize('reportes.ver')` en `/reportes/*` y `authorize('indicadores.ver')` en `/indicadores`; con `formato=csv|pdf`, el middleware `exigeExportar` pide además `reportes.exportar` (403). En JSON los listados se paginan (`page`, `limit` ≤ 100); la exportación lleva todas las filas hasta 10.000.

## R-03 · Periodos (RF-REP-03..10)

- **Decisión**: `desde` y `hasta` `AAAA-MM-DD` obligatorios en los reportes por rango; `[desde 00:00, hasta + 1 día 00:00)` de Bogotá; `hasta ≥ desde` y como máximo 366 días (92 en horas pico) → 422. `fecha` en restringidos y ocupación diaria (hoy por defecto).

## R-04 · Listados operativos (RF-REP-01..04)

- **Decisión**:
  - **usuarios**: código, documento, nombre, correo, celular, rol, estado, autorización de datos, fecha de registro; nunca `contrasena_hash`, `debe_cambiar_contrasena`, tokens ni intentos (RNF-PRI-02);
  - **vehículos**: placa, tipo, marca, modelo, color, estado y propietario (nombre y documento, o «Ocasional»);
  - **entradas**: movimientos no anulados con entrada en el rango: fecha, hora, placa, tipo, puerta de entrada, celda, ticket;
  - **salidas**: movimientos cerrados con salida en el rango: fecha, hora, placa, puerta de salida, celda, minutos;
  - **incidencias**: código, tipo, placa, fecha del evento, estado.

## R-05 · Ocupación y uso (RF-REP-06..09)

- **Decisión**:
  - **restringidos**: las restricciones activas y vigentes del día de la semana de `fecha` (spec 006); los vehículos activos cuyo dígito evaluado está en la lista de su tipo (`restricciones.reglas.digitoEvaluado`); `resumen: { total, rechazados }` y la lista de `ingreso_rechazado` de ese día;
  - **ocupación diaria**: por tipo, `COUNT(DISTINCT id_celda)` de los movimientos no anulados que estuvieron dentro ese día ÷ celdas no inhabilitadas del tipo;
  - **celdas-top** y **vehiculos-top**: movimientos no anulados con entrada en el rango, agrupados; horas = minutos de estadía (o hasta ahora si siguen dentro) ÷ 60; orden por movimientos y luego por horas; 10 filas;
  - **horas pico**: movimientos no anulados que se cruzan con el rango; para cada día del rango y cada hora, los que estaban dentro a la media hora; promedio por día de la semana y hora (7 × 24) y porcentaje sobre las celdas no inhabilitadas (cálculo en `reportes.reglas.tablaDeCalor`).

## R-06 · Financiero (RF-REP-10..12)

- **Decisión**: facturas con `fecha_emision` en el rango y su pago, concepto (`servicio` si tiene liquidación, `membresia` si tiene membresía) y tipo de vehículo (del movimiento o de la membresía). Emitidas → `resumen: { total, numero, promedio, porMetodo, porTipoVehiculo, porConcepto }` (`reportes.reglas.resumirIngresos`); anuladas → `anuladas: [...]`. Filas (CSV/PDF): número, fecha, concepto, método, tipo de vehículo, valor y estado.

## R-07 · Tablero (RF-REP-13, RF-REP-14)

- **Decisión**: `GET /indicadores?periodo=hoy|semana|mes|mes_anterior` (hoy por defecto): `{ periodo: { clave, desde, hasta }, ocupacionActual: [{ tipo, ocupadas, total, porcentaje }], entradas, salidas, ingresos, ingresosHoy, ingresosMes, tiempoPromedioMinutos, membresiasActivas, incidenciasAbiertas }`; todo en 0 sin datos. La semana va de lunes a domingo. Página `tablero.html`, primera del menú para quien tiene `indicadores.ver` (es su Inicio).

## R-08 · Pruebas

- **Decisión**: Jest con el reloj fijado y datos propios en fechas que ninguna otra suite usa (octubre de 2026), con movimientos y facturas creados por SQL donde la API no permite fechas pasadas. Postman con rangos de la semana actual y exportaciones (CSV y PDF con `binario`).
