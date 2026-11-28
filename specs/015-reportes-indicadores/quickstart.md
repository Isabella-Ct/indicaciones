# Guía rápida — 015-reportes-indicadores

Contrato: [contracts/openapi.yaml](contracts/openapi.yaml) · Modelo: [data-model.md](data-model.md).

## Preparación y pruebas

Igual que en las specs anteriores (`npm run db:reset`, `npm run dev`). Sin variables nuevas ni cambios de esquema.

```bash
npm test            # incluye tests/integration/{reportes,indicadores}.test.js y tests/unit/reportes.reglas.test.js
npm run lint
npm run test:api    # carpeta Postman «015 Reportes e indicadores»
```

## Escenarios manuales (curl)

| HU | Petición | Resultado esperado |
|---|---|---|
| HU-63 E1 | Administrador: `GET /reportes/usuarios?formato=csv` | archivo `.csv` sin la contraseña |
| HU-63 E3 | `GET /reportes/entradas?desde=2026-11-01&hasta=2026-11-30` | fecha, hora, placa, puerta y celda |
| HU-63 E5 | Operador: `GET /reportes/usuarios` | 403 |
| HU-64 E1 | `GET /reportes/restringidos?fecha=2026-11-30` (lunes) | vehículos con pico y placa y rechazos |
| HU-65 E1 | `GET /reportes/ingresos?desde=2026-11-01&hasta=2026-11-30` | total, número, promedio y distribuciones |
| HU-66 E2 | `GET /indicadores?periodo=mes_anterior` | indicadores de octubre |

## Interfaz (prueba manual)

1. Administrador: entrar y ver el Tablero (Inicio); cambiar el periodo.
2. Reportes › Operativos, Ocupación y uso, Financiero: generar cada reporte y descargar CSV y PDF.
3. Repetir en 375 px y solo con teclado.

## Colección Postman (carpeta «015 Reportes e indicadores»)

| Petición | Éxito | Error |
|---|---|---|
| GET /reportes/usuarios | 200 · CSV · PDF | 403 operador · 403 cliente |
| GET /reportes/vehiculos | 200 | — |
| GET /reportes/entradas y /salidas | 200 | 422 sin rango · 422 rango invertido |
| GET /reportes/incidencias | 200 | — |
| GET /reportes/restringidos | 200 | 422 fecha inválida |
| GET /reportes/ocupacion-diaria | 200 | — |
| GET /reportes/celdas-top y /vehiculos-top | 200 | — |
| GET /reportes/horas-pico | 200 (7 × 24) | 422 más de 92 días |
| GET /reportes/ingresos | 200 · CSV | — |
| GET /indicadores | 200 hoy · mes anterior | 422 periodo inválido · 403 operador |
