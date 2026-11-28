# Modelo de datos — 014-monitoreo-alertas

**Fuente**: SRS v2.0 §6.1 (4.14), `backend/database/schema.sql` y [research.md](research.md). **Sin cambios de esquema**; la semilla no agrega datos.

## Tablas

### `lectura_placa` (6.1 *LecturaPlaca*)

| Columna | Tipo | Restricciones | Regla |
|---|---|---|---|
| id_lectura | INT UNSIGNED | PK | — |
| placa_leida | VARCHAR(10) | NOT NULL | normalizada (mayúsculas, sin espacios ni guiones) |
| confianza | DECIMAL(5,2) | `CHECK` 0–100 | dudosa si < `LECTURA_UMBRAL_CONFIANZA` (85, RN-29) |
| id_puerta | INT UNSIGNED | FK → puerta_acceso | activa |
| fecha_hora | DATETIME | NOT NULL | la del servicio o la del servidor |
| imagen_url | VARCHAR(255) | NULL | URL de la cámara |
| estado | ENUM('pendiente','confirmada','descartada') | DEFAULT 'pendiente' | confirmada al usarla en un movimiento |
| id_movimiento | INT UNSIGNED | FK, NULL | el movimiento que la usó |

### `alerta` (6.1 *Alerta*)

| Columna | Regla |
|---|---|
| tipo | `pico_y_placa`, `ocupacion_alta`, `incidencia`, `permanencia_larga`, `sin_tarifa`, `lectura_dudosa` |
| mensaje | ≤ 200 caracteres |
| referencia | `<registro>:<id>` (research R-04); la API la traduce a `enlace` |
| leida | la marca el Administrador |

### `notificacion` (6.1 *Notificacion*)

| Columna | Regla |
|---|---|
| id_usuario | destinatario |
| tipo | `reserva`, `membresia`, `factura`, `incidencia`, `datos` |
| canal | `ambos` para los avisos al cliente |
| enviada / intentos_envio | hasta 3 intentos; después, solo en la aplicación (bitácora `fallo_correo`) |
| leida | la marca el destinatario |

## Representación en la API

```json
{ "idLectura": 7, "placa": "ABC123", "confianza": 70, "dudosa": true, "estado": "pendiente",
  "puerta": { "idPuerta": 1, "nombre": "Carrera 43" }, "fechaHora": "…", "imagenUrl": null }

{ "idAlerta": 12, "tipo": "incidencia", "mensaje": "Incidencia INC-000003: Rayón de ABC123",
  "enlace": "/incidencia.html?id=3", "fecha": "…", "leida": false }

{ "idNotificacion": 30, "tipo": "reserva", "titulo": "Reserva R-000004 confirmada", "mensaje": "…",
  "fecha": "…", "leida": false, "enviada": true }
```

## Transiciones

| Entidad | Desde | Acción | Hacia |
|---|---|---|---|
| Lectura | — | recibir | `pendiente` |
| Lectura | `pendiente` | usar en una entrada o salida | `confirmada` |
| Lectura | `pendiente` | descartar | `descartada` |
| Alerta / Notificación | sin leer | marcar | leída |
