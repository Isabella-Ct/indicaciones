# Guía rápida — 016-festivos-pico-placa

Contrato: [contracts/openapi.yaml](contracts/openapi.yaml) · Modelo: [data-model.md](data-model.md).

## Preparación y pruebas

`npm run db:reset` crea el esquema 2.3.0 con los festivos de 2026 y 2027. Para una BD 2.2.0 con datos: `migrations/003_festivos.sql`. Variables nuevas (opcionales): `NAGER_URL` (`https://date.nager.at/api/v3`) y `NAGER_TIEMPO_ESPERA_MS` (5000). El servidor sincroniza el año en curso al iniciar si no tiene festivos.

```bash
npm test            # incluye tests/integration/festivos.test.js (API externa simulada)
npm run lint
npm run test:api    # carpeta Postman «016 Festivos» (la sincronización usa la red)
```

## Escenarios manuales (curl)

| HU | Petición | Resultado esperado |
|---|---|---|
| HU-67 E1 | Administrador: `POST /festivos/sincronizacion` `{"anio":2028}` | 200 `{ recibidos, agregados, … }` |
| HU-67 E3 | con `NAGER_URL` apuntando a un puerto cerrado | 503 `FESTIVOS_NO_DISPONIBLE` |
| HU-68 E2 | el 25/12: `GET /restricciones-placa/hoy` | `festivo: { nombre: 'Navidad' }` |
| HU-69 E2 | `POST /festivos` `{"fecha":"2026-12-31","nombre":"Día cívico"}` | 201 manual; otra vez → 409 |

## Interfaz (prueba manual)

1. Administrador: Configuración › Festivos; cambiar el año, sincronizar con Nager.Date, agregar un día y desactivar uno.
2. En un festivo, el aviso de pico y placa de Celdas y Movimientos dice «Festivo: sin pico y placa».
3. Repetir en 375 px y solo con teclado.

## Colección Postman (carpeta «016 Festivos»)

| Petición | Éxito | Error |
|---|---|---|
| GET /festivos | 200 2026 | 422 año 1999 |
| POST /festivos | 201 manual | 409 duplicado · 422 nombre corto · 403 operador |
| PATCH /festivos/:id/estado | 200 inactivo y activo | 404 |
| POST /festivos/sincronizacion | 200 (o 503/504 sin red) | 422 año · 403 operador |
