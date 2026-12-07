# Pruebas de la API de Tarifas con Swagger y Thunder Client

API elegida: **Tarifas** (spec `008-tarifas`, SRS Apéndice B.1 §4.8, HU-36..HU-38). Tiene un endpoint público y endpoints protegidos por permiso, así que sirve para probar éxito, 401, 404 y 422.

| Herramienta | Dónde está | Qué prueba |
|---|---|---|
| **Swagger UI** | `http://localhost:3000/api-docs/tarifas/` (lee [`specs/008-tarifas/contracts/openapi.yaml`](../../specs/008-tarifas/contracts/openapi.yaml)) | Documentación interactiva: «Try it out» llama a la API real |
| **Thunder Client** (3.x) | [`thunder/thunder-collection_PARKO-Tarifas.json`](thunder/thunder-collection_PARKO-Tarifas.json) + [`thunder/thunder-environment_PARKO-local.json`](thunder/thunder-environment_PARKO-local.json) | 6 peticiones con 17 pruebas automáticas |

Antes de empezar (en `backend/`): `npm run db:reset` y luego `npm run dev` (en Windows, `npm.cmd run dev` si PowerShell bloquea `npm`).

## 1. Swagger UI

### Capturas (2026-12-07, generadas con `node herramientas/capturas-swagger.js`)

| Escenario | Resultado | Captura |
|---|:-:|---|
| Vista general del contrato | — | [00-swagger-ui-tarifas.png](swagger/capturas/00-swagger-ui-tarifas.png) |
| `GET /tarifas?vigentes=true` (público) | ✅ 200 | [01](swagger/capturas/01-get-tarifas-vigentes-publico-200.png) |
| `GET /tarifas?tipoVehiculo=carro&limit=10` con token de Administrador | ✅ 200 | [02](swagger/capturas/02-get-tarifas-listado-admin-200.png) |
| `GET /tarifas` sin token | ✅ 401 | [03](swagger/capturas/03-get-tarifas-sin-token-401.png) |
| `POST /tarifas` con cuerpo `{}` | ✅ 422 con detalle por campo | [04](swagger/capturas/04-post-tarifas-cuerpo-vacio-422.png) |
| `PATCH /tarifas/99999/estado` | ✅ 404 `TARIFA_NO_ENCONTRADA` | [05](swagger/capturas/05-patch-estado-no-existe-404.png) |

En las capturas se oculta el comando `curl` de Swagger, porque lleva el token completo.

### Cómo hacerlo a mano

1. Abra `http://localhost:3000/api-docs/tarifas/`.
2. Consiga un token: en otra pestaña, o en Thunder (petición 01), haga `POST http://localhost:3000/api/v1/auth/login` con
   `{ "tipoDocumento": "CC", "numeroDocumento": "1000000001", "contrasena": "Admin2026*" }` y copie `data.token`.
3. En Swagger pulse **Authorize** (candado verde), pegue el token **sin** la palabra `Bearer` → **Authorize** → **Close**.
4. Abra una operación (por ejemplo `GET /tarifas`) → **Try it out** → llene los parámetros → **Execute**.
5. Baje a **Server response**: ahí están el código (200, 401, 422…) y el cuerpo `{ ok, data, meta, error }`. Tome la captura (Windows: `Win + Shift + S`).
6. Para el 401: **Authorize** → **Logout** y vuelva a ejecutar `GET /tarifas` sin `vigentes`.

## 2. Thunder Client (VS Code)

### Resultado (2026-12-07, Thunder Client 3.2.7 en VS Code, **Run All**)

**1 iteración aprobada, 0 fallidas**: 6 peticiones y 16/16 pruebas en verde (la regla que guarda el token en la 01 no cuenta como prueba). Los códigos 401, 422 y 404 son los esperados en los casos de error.

![Run All de la colección PARKO · 008 Tarifas en Thunder Client](thunder/capturas/run-all-tarifas.png)

La colección también se puede comprobar sin VS Code con `node herramientas/verificar-thunder.js`, que la ejecuta con las mismas reglas de prueba.

### Cómo hacerlo a mano

1. **Instalar:** en VS Code, `Ctrl + Shift + X` → busque **Thunder Client** (autor *Ranga Vadhineni*) → **Install**. Aparece el ícono del rayo en la barra lateral.
2. **Importar el entorno:** pestaña **Env** → menú `≡` → **Import** → elija `backend/docs/thunder/thunder-environment_PARKO-local.json`. Luego márquelo como activo: clic derecho en **PARKO local** → **Set Active** (o la estrella).
3. **Importar la colección:** pestaña **Collections** → menú `≡` → **Import** → `backend/docs/thunder/thunder-collection_PARKO-Tarifas.json`.
4. **Correr todo:** en la colección **PARKO · 008 Tarifas**, menú `…` → **Run All** → **Run**. Deben salir las 6 peticiones en verde (*Pass*). La 01 guarda el token en `{{token}}` y las demás lo usan.
5. **Captura:** tome la pantalla del resultado de **Run All** (`Win + Shift + S`). Si quiere ver el detalle de una petición, ábrala, pulse **Send** y abra la pestaña **Tests** de la respuesta.

Si la 03, 05 o 06 dan 401, la 01 no guardó el token: revise que el entorno **PARKO local** esté activo y corra la 01 primero.

| # | Petición | Esperado | Pruebas |
|---|---|:-:|---|
| 01 | `POST /auth/login` (Administrador) | 200 | código, `json.ok`, guarda `json.data.token` en `{{token}}` |
| 02 | `GET /tarifas?vigentes=true` (sin token) | 200 | código, `json.ok`, `json.data` es arreglo, tiempo < 2 s |
| 03 | `GET /tarifas?tipoVehiculo=carro&limit=10` | 200 | código, `json.ok`, `json.meta.limit = 10` |
| 04 | `GET /tarifas` sin token | 401 | código, `json.error.code = NO_AUTENTICADO` |
| 05 | `POST /tarifas` con `{}` | 422 | código, `VALIDACION`, primer campo con error = `nombre` |
| 06 | `PATCH /tarifas/99999/estado` | 404 | código, `TARIFA_NO_ENCONTRADA` |
