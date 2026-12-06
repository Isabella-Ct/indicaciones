# Matriz de escenarios de error (E01–E10) por módulo

Generada con `node herramientas/matriz-errores.js` a partir de las tablas `casos` de `backend/tests/integration/errores/<modulo>.errores.test.js`. Cada celda cuenta las pruebas que cubren el escenario; **N/A** lleva su justificación en el detalle.

## Resumen

| Módulo | E01 | E02 | E03 | E04 | E05 | E06 | E07 | E08 | E09 | E10 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 001-roles-permisos | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 1 | ✔ 1 | ✔ 1 |
| 002-gestion-usuarios | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 |
| 003-gestion-acceso | ✔ 1 | ✔ 1 | N/A | ✔ 1 | ✔ 2 | N/A | N/A | ✔ 1 | ✔ 1 | ✔ 1 |
| 004-parqueaderos-celdas | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 2 | ✔ 1 | ✔ 1 |
| 005-vehiculos | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 |
| 006-pico-y-placa | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 1 | ✔ 1 | ✔ 1 |
| 007-control-ingreso-salida | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 |
| 008-tarifas | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 1 | ✔ 1 | ✔ 1 |
| 009-facturacion-pagos | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 |
| 010-membresias | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 |
| 011-descuentos | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 1 | ✔ 1 | ✔ 1 |
| 012-reservas | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 |
| 013-incidencias | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 |
| 014-monitoreo-alertas | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 3 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 |
| 015-reportes-indicadores | ✔ 1 | ✔ 1 | N/A | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 1 | N/A | ✔ 1 |
| 016-festivos-pico-placa | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 1 | ✔ 2 | ✔ 1 | N/A | ✔ 1 | ✔ 1 | ✔ 1 |

Total: **171 pruebas** de escenario y **12** celdas N/A justificadas, en 16 módulos. Ninguna celda queda vacía.

## Escenarios

| ID | Escenario | Respuesta esperada (según la API implementada) |
|---|---|---|
| E01 | falta un campo obligatorio | 422 `VALIDACION` + `details` por campo |
| E02 | formato o tipo inválido | 422 `VALIDACION` + `details` por campo |
| E03 | parámetro de ruta inválido | 422 `VALIDACION` (los `params` se validan con zod) |
| E04 | petición sin token | 401 |
| E05 | token inválido o revocado | 401 |
| E06 | rol sin el permiso requerido | 403 |
| E07 | Cliente sobre el recurso de otro | 403 o 404 |
| E08 | recurso inexistente | 404 |
| E09 | duplicado o conflicto de estado | 409 |
| E10 | regla de negocio violada | 409 o 422 con su `code` |

> **Diferencia con el prompt de corrección:** allí E01–E03 esperaban 400. La API (constitución §II, `middleware/validate.js`) responde **422** a toda validación de campos o parámetros y reserva el 400 para JSON mal formado (`JSON_INVALIDO`). Las pruebas fijan el comportamiento real; no se cambió la API.

## Detalle por módulo

### 001-roles-permisos

Archivo: `backend/tests/integration/errores/roles-permisos.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /roles · admin` | 422 · `VALIDACION` |
| E02 | `E02 · POST /roles · admin` | 422 |
| E03 | `E03 · GET /roles/abc · admin` | 422 |
| E04 | `E04 · GET /roles · sin-token` | 401 |
| E05 | `E05 · GET /roles · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /roles · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /roles · operador` | 403 |
| E07 | **N/A** | Los roles y permisos son un catálogo sin dueño: ningún recurso pertenece a un Cliente (el 403 del Cliente se prueba en E06). |
| E08 | `E08 · GET /roles/999999 · admin` | 404 · `ROL_NO_ENCONTRADO` |
| E09 | `E09 · POST /roles · admin` | 409 |
| E10 | `E10 · PATCH /roles/1/estado · admin · RN-01: un rol base no se inactiva` | 409 / 422 |

### 002-gestion-usuarios

Archivo: `backend/tests/integration/errores/gestion-usuarios.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /usuarios · admin` | 422 · `VALIDACION` |
| E02 | `E02 · POST /usuarios · admin` | 422 |
| E03 | `E03 · GET /usuarios/abc · admin` | 422 |
| E04 | `E04 · GET /usuarios · sin-token` | 401 |
| E05 | `E05 · GET /usuarios · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /usuarios · token-revocado:supervisor · revocado tras logout` | 401 |
| E06 | `E06 · POST /usuarios · cliente` | 403 |
| E07 | `E07 · GET /usuarios/5 · cliente · RNF-PRI-02: datos de otra persona` | 403 / 404 |
| E08 | `E08 · GET /usuarios/999999 · admin` | 404 · `USUARIO_NO_ENCONTRADO` |
| E09 | `E09 · POST /usuarios · admin · documento ya registrado` | 409 |
| E10 | `E10 · POST /usuarios · admin · rol inexistente o inactivo` | 422 |

### 003-gestion-acceso

Archivo: `backend/tests/integration/errores/gestion-acceso.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /auth/login · sin-token` | 422 |
| E02 | `E02 · POST /auth/login · sin-token` | 422 |
| E03 | **N/A** | Ningún endpoint de autenticación recibe parámetros de ruta: todos son POST/PUT sobre rutas fijas (/auth/login, /registro, /recuperar…). |
| E04 | `E04 · PUT /auth/contrasena · sin-token` | 401 |
| E05 | `E05 · PUT /auth/contrasena · token-invalido · token inválido` | 401 |
| E05 | `E05 · PUT /auth/contrasena · token-revocado:operador · revocado tras logout` | 401 |
| E06 | **N/A** | Los endpoints de acceso no exigen un permiso de rol (basta la sesión); el 403 por contraseña temporal pendiente (CAMBIO_CONTRASENA_REQUERIDO) se prueba en acceso.test.js, HU-12 E4. |
| E07 | **N/A** | Cada operación de acceso actúa solo sobre la sesión y la cuenta del propio usuario (el id sale del token): no existe un recurso ajeno al que apuntar. |
| E08 | `E08 · POST /auth/login · sin-token · documento inexistente: 401 genérico por diseño (RF-ACC-02), nunca 404` | 401 · `CREDENCIALES_INVALIDAS` |
| E09 | `E09 · POST /auth/registro · sin-token` | 409 · `CUENTA_EXISTENTE` |
| E10 | `E10 · POST /auth/login · sin-token · RN-06: usuario inactivo no inicia sesión` | 401 / 403 |

### 004-parqueaderos-celdas

Archivo: `backend/tests/integration/errores/parqueaderos-celdas.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /parqueaderos · admin` | 422 |
| E01 | `E01 · POST /celdas · admin` | 422 |
| E02 | `E02 · POST /parqueaderos · admin` | 422 |
| E03 | `E03 · GET /parqueaderos/abc · admin` | 422 |
| E04 | `E04 · GET /parqueaderos · sin-token` | 401 |
| E05 | `E05 · GET /celdas · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /celdas · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /parqueaderos · operador` | 403 |
| E07 | **N/A** | Parqueaderos y celdas son infraestructura de la sede, sin propietario: ningún registro pertenece a un Cliente (su 403 se prueba en E06 y en celdas.test.js HU-22). |
| E08 | `E08 · GET /parqueaderos/999999 · admin` | 404 |
| E08 | `E08 · GET /celdas/999999 · admin` | 404 |
| E09 | `E09 · POST /parqueaderos · admin · nombre repetido` | 409 |
| E10 | `E10 · POST /celdas · admin · RN-10: parqueadero inactivo` | 409 / 422 |

### 005-vehiculos

Archivo: `backend/tests/integration/errores/vehiculos.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /vehiculos · admin` | 422 |
| E02 | `E02 · POST /vehiculos · admin` | 422 |
| E03 | `E03 · GET /vehiculos/abc · admin` | 422 |
| E04 | `E04 · GET /vehiculos · sin-token` | 401 |
| E05 | `E05 · GET /vehiculos · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /vehiculos · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /vehiculos · cliente` | 403 |
| E07 | `E07 · GET /vehiculos/3 · cliente · RNF-PRI-02: vehículo de otro cliente` | 403 / 404 |
| E08 | `E08 · GET /vehiculos/999999 · admin` | 404 |
| E09 | `E09 · POST /vehiculos · admin` | 409 · `PLACA_DUPLICADA` |
| E10 | `E10 · POST /vehiculos · admin · RN-11: formato de placa de moto` | 422 |

### 006-pico-y-placa

Archivo: `backend/tests/integration/errores/pico-y-placa.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /restricciones-placa · admin` | 422 |
| E02 | `E02 · POST /restricciones-placa · admin` | 422 |
| E03 | `E03 · PUT /restricciones-placa/abc · admin` | 422 |
| E04 | `E04 · GET /restricciones-placa · sin-token` | 401 |
| E05 | `E05 · GET /restricciones-placa · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /restricciones-placa · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /restricciones-placa · operador` | 403 |
| E07 | **N/A** | Las restricciones de pico y placa son configuración global sin propietario; el Cliente solo las consulta (permiso restricciones.ver) y no puede apuntar a datos de otra persona. |
| E08 | `E08 · DELETE /restricciones-placa/999999 · admin` | 404 |
| E09 | `E09 · POST /restricciones-placa · admin · RN-14: vigencias cruzadas el mismo día y tipo` | 409 |
| E10 | `E10 · POST /restricciones-placa · admin · la hora de fin debe ser posterior a la de inicio` | 422 |

### 007-control-ingreso-salida

Archivo: `backend/tests/integration/errores/control-ingreso-salida.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /movimientos · operador` | 422 |
| E02 | `E02 · POST /movimientos · operador` | 422 |
| E03 | `E03 · POST /movimientos/abc/salida · operador` | 422 |
| E04 | `E04 · GET /movimientos · sin-token` | 401 |
| E05 | `E05 · GET /movimientos · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /movimientos · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /movimientos · cliente` | 403 |
| E07 | `E07 · GET /tickets/T-000001 · cliente · el Cliente no consulta tickets ajenos` | 403 / 404 |
| E08 | `E08 · GET /tickets/T-999999 · operador` | 404 |
| E08 | `E08 · POST /movimientos/999999/salida · operador` | 404 |
| E09 | `E09 · POST /movimientos · operador · RN-15: la placa ya tiene un movimiento abierto` | 409 |
| E10 | `E10 · POST /movimientos · operador · la entrada no puede registrarse por una puerta solo de salida` | 409 / 422 |

### 008-tarifas

Archivo: `backend/tests/integration/errores/tarifas.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /tarifas · admin` | 422 |
| E02 | `E02 · POST /tarifas · admin` | 422 |
| E03 | `E03 · PUT /tarifas/abc · admin` | 422 |
| E04 | `E04 · GET /tarifas · sin-token · sin ?vigentes=true la consulta no es pública` | 401 |
| E05 | `E05 · GET /tarifas · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /tarifas · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /tarifas · operador` | 403 |
| E07 | **N/A** | Las tarifas son un catálogo sin propietario: el Cliente solo ve las vigentes por la consulta pública y no existen tarifas de otra persona. |
| E08 | `E08 · PUT /tarifas/999999 · admin` | 404 |
| E09 | `E09 · POST /tarifas · admin · RN-18: se cruza con la vigente` | 409 · `TARIFA_SUPERPUESTA` |
| E10 | `E10 · POST /tarifas · admin · RF-TAR-02: el tope diario no puede ser menor que la primera hora` | 422 |

### 009-facturacion-pagos

Archivo: `backend/tests/integration/errores/facturacion-pagos.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /pagos · operador` | 422 |
| E02 | `E02 · POST /pagos · operador` | 422 |
| E03 | `E03 · GET /facturas/abc · admin` | 422 |
| E04 | `E04 · GET /facturas · sin-token` | 401 |
| E05 | `E05 · GET /facturas · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /facturas · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · PATCH /facturas/1/anulacion · operador` | 403 |
| E07 | `E07 · GET /facturas/1 · cliente · RNF-PRI-02: factura de otra persona` | 403 / 404 |
| E08 | `E08 · GET /facturas/999999 · admin` | 404 |
| E08 | `E08 · POST /pagos · operador` | 404 |
| E09 | `E09 · POST /pagos · operador · RN-22: el movimiento ya está pagado` | 409 |
| E10 | `E10 · POST /pagos · operador · pago en efectivo con valor recibido insuficiente` | 422 |

### 010-membresias

Archivo: `backend/tests/integration/errores/membresias.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /membresias · admin` | 422 |
| E01 | `E01 · POST /planes-membresia · admin` | 422 |
| E02 | `E02 · POST /membresias · admin` | 422 |
| E03 | `E03 · PATCH /membresias/abc/cancelacion · admin` | 422 |
| E04 | `E04 · GET /membresias · sin-token` | 401 |
| E05 | `E05 · GET /membresias · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /membresias · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /planes-membresia · operador` | 403 |
| E07 | `E07 · POST /membresias · cliente · RNF-PRI-02: el Cliente no suscribe el vehículo de otro` | 403 |
| E08 | `E08 · PATCH /membresias/999999/cancelacion · admin` | 404 |
| E09 | `E09 · POST /planes-membresia · admin · nombre de plan repetido` | 409 |
| E10 | `E10 · POST /membresias · admin · RN-23: una moto no puede usar un plan de carros` | 422 |

### 011-descuentos

Archivo: `backend/tests/integration/errores/descuentos.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /descuentos · admin` | 422 |
| E02 | `E02 · POST /descuentos · admin` | 422 |
| E03 | `E03 · PUT /descuentos/abc · admin` | 422 |
| E04 | `E04 · GET /descuentos · sin-token` | 401 |
| E05 | `E05 · GET /descuentos · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /descuentos · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /descuentos · operador` | 403 |
| E07 | **N/A** | Los descuentos son un catálogo de la sede sin propietario; el Cliente no tiene permisos sobre el módulo (su 403 se prueba en E06 con el mismo mecanismo y en descuentos.test.js HU-49 E3). |
| E08 | `E08 · PUT /descuentos/999999 · admin` | 404 |
| E09 | `E09 · POST /descuentos · admin` | 409 · `DESCUENTO_DUPLICADO` |
| E10 | `E10 · POST /descuentos · admin · RF-DES-01: un porcentaje va de 1 a 100` | 422 |

### 012-reservas

Archivo: `backend/tests/integration/errores/reservas.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /reservas · admin` | 422 |
| E02 | `E02 · POST /reservas · admin` | 422 |
| E03 | `E03 · PATCH /reservas/abc/cancelacion · admin` | 422 |
| E04 | `E04 · GET /reservas · sin-token` | 401 |
| E05 | `E05 · GET /reservas · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /reservas · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · GET /reservas · cliente · el listado del personal exige reservas.ver` | 403 |
| E07 | `E07 · POST /reservas · cliente · RNF-PRI-02: el Cliente no reserva con el vehículo de otro cliente` | 403 |
| E08 | `E08 · PATCH /reservas/999999/cancelacion · admin` | 404 |
| E09 | `E09 · POST /reservas · admin · RN-26: el vehículo ya tiene una reserva cruzada` | 409 |
| E10 | `E10 · POST /reservas · admin · RN-26: máximo 7 días de anticipación` | 422 |

### 013-incidencias

Archivo: `backend/tests/integration/errores/incidencias.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /incidencias · operador` | 422 |
| E02 | `E02 · POST /incidencias · operador` | 422 |
| E03 | `E03 · GET /incidencias/abc · admin` | 422 |
| E04 | `E04 · GET /incidencias · sin-token` | 401 |
| E05 | `E05 · GET /incidencias · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /incidencias · token-revocado:supervisor · revocado tras logout` | 401 |
| E06 | `E06 · POST /incidencias · cliente` | 403 |
| E07 | `E07 · GET /incidencias/1 · cliente · el Cliente no consulta incidencias` | 403 / 404 |
| E08 | `E08 · GET /incidencias/999999 · admin` | 404 |
| E09 | `E09 · PATCH (ruta dinámica) · admin · RN-28: la incidencia ya está cerrada` | 409 |
| E10 | `E10 · PATCH (ruta dinámica) · admin · RN-28: no se cierra sin solución` | 422 |

### 014-monitoreo-alertas

Archivo: `backend/tests/integration/errores/monitoreo-alertas.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /lecturas-placa · sin-token` | 422 |
| E02 | `E02 · POST /lecturas-placa · sin-token` | 422 |
| E03 | `E03 · PATCH /alertas/abc/lectura · admin` | 422 |
| E04 | `E04 · GET /alertas · sin-token · API protegida por JWT` | 401 |
| E04 | `E04 · POST /lecturas-placa · sin-token · sin clave de integración` | 401 |
| E05 | `E05 · GET /alertas · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /alertas · token-revocado:operador · revocado tras logout` | 401 |
| E05 | `E05 · POST /lecturas-placa · sin-token · clave de integración inválida` | 401 |
| E06 | `E06 · GET /lecturas-placa · cliente` | 403 |
| E07 | `E07 · PATCH /notificaciones/999999/lectura · cliente · RNF-PRI-02: la notificación de otro usuario no se revela (404)` | 403 / 404 |
| E08 | `E08 · PATCH /alertas/999999/lectura · admin` | 404 |
| E09 | `E09 · PATCH (ruta dinámica) · admin · la lectura ya fue descartada` | 409 / 422 |
| E10 | `E10 · POST /lecturas-placa · sin-token · la puerta de la lectura debe existir (RF-MON-01)` | 404 / 422 |

### 015-reportes-indicadores

Archivo: `backend/tests/integration/errores/reportes-indicadores.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · GET /reportes/entradas · admin` | 422 |
| E02 | `E02 · GET /reportes/entradas?desde=2026-13-45&hasta=abc · admin` | 422 |
| E03 | **N/A** | Los reportes e indicadores solo reciben parámetros de consulta (desde, hasta, formato…): no existen rutas con identificador. |
| E04 | `E04 · GET /reportes/usuarios · sin-token` | 401 |
| E05 | `E05 · GET /indicadores · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /indicadores · token-revocado:supervisor · revocado tras logout` | 401 |
| E06 | `E06 · GET /reportes/usuarios · operador` | 403 |
| E07 | **N/A** | Los reportes son agregados de la sede sin dueño: el Cliente no tiene reportes.ver ni indicadores.ver (su 403 se prueba en E06 y en reportes.test.js HU-63 E5). |
| E08 | `E08 · GET /reportes/no-existe · admin · reporte inexistente` | 404 · `RUTA_NO_ENCONTRADA` |
| E09 | **N/A** | Los reportes son consultas de solo lectura: no crean ni cambian estado, así que no hay duplicados ni conflictos de estado posibles. |
| E10 | `E10 · GET /reportes/entradas?desde=2026-12-31&hasta=2026-12-01 · admin · RN-30: el rango no puede estar invertido` | 422 |

### 016-festivos-pico-placa

Archivo: `backend/tests/integration/errores/festivos-pico-placa.errores.test.js`

| Escenario | Prueba (nombre en Jest) | Esperado |
|---|---|---|
| E01 | `E01 · POST /festivos · admin` | 422 |
| E02 | `E02 · POST /festivos · admin` | 422 |
| E03 | `E03 · PATCH /festivos/abc/estado · admin` | 422 |
| E04 | `E04 · GET /festivos · sin-token` | 401 |
| E05 | `E05 · GET /festivos · token-invalido · token inválido` | 401 |
| E05 | `E05 · GET /festivos · token-revocado:operador · revocado tras logout` | 401 |
| E06 | `E06 · POST /festivos · operador` | 403 |
| E07 | **N/A** | Los festivos son un calendario global sin propietario; el Cliente no tiene permisos de pico y placa más allá de consultar (el 403 del Cliente es el mismo mecanismo de E06). |
| E08 | `E08 · PATCH /festivos/999999/estado · admin` | 404 |
| E09 | `E09 · POST /festivos · admin · la fecha ya existe` | 409 |
| E10 | `E10 · POST /festivos/sincronizacion · admin · el año va de 2000 a 2100` | 422 |
