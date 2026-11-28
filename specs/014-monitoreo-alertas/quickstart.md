# Guía rápida — 014-monitoreo-alertas

Contrato: [contracts/openapi.yaml](contracts/openapi.yaml) · Modelo: [data-model.md](data-model.md).

## Preparación y pruebas

Igual que en las specs anteriores (`npm run db:reset`, `npm run dev`). Variables nuevas: `CLAVE_INTEGRACION_PLACAS` (en desarrollo, `parko-desarrollo-clave-placas` por defecto; obligatoria en producción) y `LECTURA_UMBRAL_CONFIANZA` (85). El control de permanencias y los reintentos de correo corren cada minuto; el aviso de membresías, cada día.

```bash
npm test            # incluye tests/integration/{lecturas,alertas,notificaciones}.test.js
npm run lint
npm run test:api    # carpeta Postman «014 Monitoreo y alertas»
```

## Escenarios manuales (curl)

| HU | Petición | Resultado esperado |
|---|---|---|
| HU-59 E1 | `curl -H "X-Clave-Integracion: parko-desarrollo-clave-placas" -d '{"placa":"ABC123","confianza":95,"idPuerta":1}' …/lecturas-placa` | 201 pendiente, no dudosa |
| HU-59 E2 | la misma con `"confianza":70` | 201 dudosa y alerta `lectura_dudosa` |
| HU-59 E3 | sin el encabezado | 401 |
| HU-60 E2 | Administrador: `GET /alertas?leida=false` | la más reciente primero, con `enlace` y `meta.noLeidas` |
| HU-62 E1 | Cliente: `GET /usuarios/me/notificaciones` | sus notificaciones con `meta.noLeidas` |

## Interfaz (prueba manual)

1. Administrador: la campana de alertas con el número de no leídas; abrir la de una incidencia lleva a su detalle; bandeja Alertas.
2. Operador: en Movimientos, enviar una lectura por curl a la puerta elegida y usarla en la entrada; con una dudosa, confirmar la placa.
3. Cliente: la campana de notificaciones y la página Notificaciones.
4. Repetir en 375 px y solo con teclado.

## Colección Postman (carpeta «014 Monitoreo y alertas»)

| Petición | Éxito | Error |
|---|---|---|
| POST /lecturas-placa | 201 al 95 % · 201 dudosa al 70 % | 401 sin clave · 401 clave errada · 422 confianza 120 |
| GET /lecturas-placa | 200 pendientes de la puerta | 403 cliente |
| PATCH /lecturas-placa/:id/descarte | 200 | 409 ya descartada |
| POST /movimientos (con lectura dudosa) | 201 con `confirmarLectura` | 409 sin confirmar |
| GET /alertas | 200 administrador | 403 operador |
| PATCH /alertas/:id/lectura | 200 | 404 |
| GET /usuarios/me/notificaciones | 200 cliente | 401 |
| PATCH /notificaciones/:id/lectura | 200 | 404 ajena |
