# Modelo de datos — 016-festivos-pico-placa

**Fuente**: [research.md](research.md). **Cambio de esquema 2.2.0 → 2.3.0**: tabla nueva `festivo` (`migrations/003_festivos.sql`); la semilla agrega los festivos de 2026 y 2027.

## Tabla `festivo` `[Propuesta]`

| Columna | Tipo | Restricciones | Regla |
|---|---|---|---|
| id_festivo | INT UNSIGNED | PK | — |
| fecha | DATE | NOT NULL, `UNIQUE uq_festivo_fecha` | una por día; repetida → 409 |
| nombre | VARCHAR(80) | NOT NULL | `localName` de Nager.Date o el del Administrador (3–80) |
| fuente | ENUM('nager','manual') | NOT NULL | la sincronización no toca los `manual` |
| estado | ENUM('activo','inactivo') | DEFAULT 'activo' | inactivo: vuelve a aplicar el pico y placa |
| created_at, updated_at | DATETIME | — | — |

## Representación en la API

```json
{ "idFestivo": 15, "fecha": "2026-10-12", "nombre": "Día de la Raza", "fuente": "nager", "estado": "activo", "diaSemana": "lunes" }
```

Sincronización: `{ "anio": 2027, "recibidos": 19, "agregados": 19, "actualizados": 0, "sinCambios": 0 }`.

Pico y placa de hoy (spec 006): agrega `"festivo": { "fecha": "2026-12-25", "nombre": "Navidad" }` y `"mensaje": "Festivo: sin pico y placa (Navidad)"`.

## Transiciones

| Desde | Acción | Hacia |
|---|---|---|
| — | sincronizar (nuevo) o agregar manual | `activo` |
| `activo` | desactivar | `inactivo` (aplica el pico y placa) |
| `inactivo` | activar | `activo` |
| `nager` | sincronizar de nuevo | mismo estado; nombre actualizado |
