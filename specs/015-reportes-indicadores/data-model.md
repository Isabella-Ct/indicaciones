# Modelo de datos — 015-reportes-indicadores

**Fuente**: SRS v2.0 §6.1, `backend/database/schema.sql` y [research.md](research.md). **Sin cambios de esquema ni de semilla**: los reportes leen las tablas de las specs anteriores.

## Tablas que se leen

| Reporte | Tablas | Filtro |
|---|---|---|
| usuarios | `usuario`, `rol` | todos; sin columnas de autenticación |
| vehículos | `vehiculo`, `usuario` | todos |
| entradas | `movimiento`, `vehiculo`, `puerta_acceso`, `celda`, `ticket` | `estado <> 'anulado'`, entrada en el rango |
| salidas | ídem | `estado = 'cerrado'`, salida en el rango |
| incidencias | `incidencia`, `vehiculo` | fecha del evento en el rango |
| restringidos | `restriccion_placa`, `vehiculo`, `ingreso_rechazado` | día de la semana y vigencia; rechazos del día |
| ocupación diaria | `movimiento`, `celda` | no anulados que estuvieron dentro ese día |
| celdas-top / vehículos-top | `movimiento`, `celda`, `vehiculo` | no anulados, entrada en el rango |
| horas pico | `movimiento`, `celda` | no anulados que se cruzan con el rango |
| ingresos | `factura`, `pago`, `liquidacion`, `movimiento`, `membresia`, `vehiculo` | emisión en el rango; anuladas aparte |
| indicadores | `celda`, `movimiento`, `factura`, `membresia`, `incidencia` | periodo elegido; ocupación, membresías e incidencias «ahora» |

## Forma común de un reporte

```json
{
  "titulo": "Entradas",
  "periodo": { "desde": "2026-11-01", "hasta": "2026-11-30" },
  "columnas": [{ "clave": "fecha", "titulo": "Fecha" }, { "clave": "hora", "titulo": "Hora" }, { "clave": "placa", "titulo": "Placa" }],
  "filas": [{ "fecha": "2026-11-28", "hora": "08:10", "placa": "ABC123" }],
  "resumen": { "total": 1 }
}
```

`meta: { page, limit, total }` en los listados paginados. Con `formato=csv` o `formato=pdf`, el mismo reporte se descarga como archivo (`reporte-<nombre>-<desde>-<hasta>.csv|pdf`).

## Indicadores

```json
{
  "periodo": { "clave": "mes_anterior", "desde": "2026-10-01", "hasta": "2026-10-31" },
  "ocupacionActual": [{ "tipo": "carro", "ocupadas": 12, "total": 30, "porcentaje": 40 }],
  "entradas": 410, "salidas": 405, "ingresos": 3250000, "ingresosHoy": 98000, "ingresosMes": 2100000,
  "tiempoPromedioMinutos": 96, "membresiasActivas": 14, "incidenciasAbiertas": 2
}
```
