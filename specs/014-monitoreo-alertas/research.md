# Investigación — 014-monitoreo-alertas

**Fecha**: 2026-11-27 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Precedencia: rúbrica → constitución → SRS v2.0 → HU → spec → `CLAUDE.md`. Las tablas `lectura_placa` (con `CHECK` de confianza 0–100), `alerta` (con los 6 tipos de RF-MON-04) y `notificacion` (con `canal`, `enviada`, `intentos_envio` y `leida`) ya existen: **sin cambios de esquema**. Hoy ya escriben alertas la liquidación (`sin_tarifa`, spec 009) y las incidencias (spec 013), y notificaciones los usuarios (spec 002) y las reservas (spec 012).

---

## R-01 · Tres módulos

- **Decisión**:
  - `modules/lecturas/` (`/lecturas-placa`);
  - `modules/alertas/` (`/alertas`): `alertas.service.crear(conexion, { tipo, mensaje, referencia, unica })`, que usan los generadores nuevos;
  - `modules/notificaciones/` (`/notificaciones`, `/usuarios/me/notificaciones`): `notificaciones.service.crear(conexion, …)` → aviso, `enviar(avisos)` después del commit, `reintentar()` y `marcarLeida`. Las reservas (spec 012) pasan a usarlo.
- `alertas.reglas.js` y `notificaciones.reglas.js` tienen las funciones puras (enlace de la alerta, ocupación alta, permanencia larga, si quedan intentos).

## R-02 · Clave de integración (RF-MON-01)

- **Decisión**: middleware `autenticarIntegracion` (encabezado `X-Clave-Integracion`, comparación con `crypto.timingSafeEqual`). `CLAVE_INTEGRACION_PLACAS` en `config/env.js`: en desarrollo y pruebas tiene un valor por defecto; en producción, si está vacía, el endpoint responde siempre 401. La ruta `POST /lecturas-placa` se monta antes del grupo con JWT (no es un usuario).

## R-03 · Lecturas (RF-MON-01..03, RN-29)

- **Decisión**:
  - `POST /lecturas-placa { placa, confianza, idPuerta, fechaHora?, imagenUrl? }`: placa normalizada; puerta existente y activa (422); `fechaHora` del servicio o la del servidor; guarda `pendiente`. Si `confianza < LECTURA_UMBRAL_CONFIANZA` (85), la lectura es dudosa y se crea la alerta `lectura_dudosa` («Lectura dudosa de ABC12 (70 %) en Carrera 43»). Responde 201 `{ idLectura, placa, confianza, dudosa, estado }`.
  - `GET /lecturas-placa?puerta&estado&page&limit` (`lecturas.ver`): la más reciente primero, con `dudosa` y el nombre de la puerta.
  - `PATCH /lecturas-placa/:id/descarte` `[Propuesta]` (`lecturas.ver`): pendiente → `descartada`; si no, 409.
  - **Uso en el movimiento**: `POST /movimientos` y `POST /movimientos/:id/salida` aceptan `idLectura` y `confirmarLectura`. Dentro de la transacción: la lectura debe estar pendiente (409 `LECTURA_NO_PENDIENTE`) y ser de la misma puerta (422 en `idLectura`); si es dudosa y la placa del movimiento es la leída, exige `confirmarLectura: true` (409 `LECTURA_POR_CONFIRMAR`); si el operador corrigió la placa, basta con la corrección. Después, la lectura queda `confirmada` con `id_movimiento`.

## R-04 · Generadores de alertas (RF-MON-04)

| Tipo | Dónde | Referencia | Sin duplicar |
|---|---|---|---|
| `pico_y_placa` | rechazo de la entrada (spec 007), después del rollback | `rechazo:<placa>` | una por intento |
| `incidencia` | spec 013 (sin cambios) | `incidencia:<id>` | una por incidencia |
| `sin_tarifa` | spec 009 (sin cambios) | `movimiento:<id>` | una sin leer por movimiento |
| `ocupacion_alta` | después de cada entrada | `ocupacion:<idParqueadero>:<tipo>` | una sin leer |
| `permanencia_larga` | control cada minuto (`alertas.controlarPermanencias(ahora)`) | `permanencia:<idMovimiento>` | una por movimiento |
| `lectura_dudosa` | `POST /lecturas-placa` | `lectura:<id>` | una por lectura |

- **Ocupación**: celdas `ocupada` / celdas no inhabilitadas del tipo en el parqueadero > 90 %.

## R-05 · Bandeja de alertas (RF-MON-05)

- **Decisión**: `GET /alertas?leida&tipo&page&limit` (`alertas.ver`): la más reciente primero, con `enlace` calculado de la referencia (`incidencia:<id>` → `/incidencia.html?id=<id>`, `movimiento`/`permanencia`/`rechazo`/`lectura` → `/movimientos.html`, `ocupacion` → `/celdas.html`) y `meta.noLeidas`. `PATCH /alertas/:id/lectura` (`alertas.editar`) la marca leída (idempotente).

## R-06 · Notificaciones al cliente (RF-MON-06, RF-MON-07)

- **Decisión**:
  - **Reservas**: la spec 012 ya las crea; ahora usan `notificaciones.service`.
  - **Membresía**: `membresias.avisarVencimientos(hoy)` en el proceso diario de la spec 010: activas con 5 días restantes (`fecha_fin = hoy + 4`), una notificación tipo `membresia` por membresía, sin repetir en el mismo día (título con el código del vehículo y la fecha de fin).
  - **Facturas**: `facturas.emitir` (spec 009) crea la notificación tipo `factura` del cliente con el envío del PDF (enviada según el resultado). Las facturas de membresía se emiten al suscribir y al renovar.
  - **Reintentos**: `notificaciones.reintentar()` cada minuto: notificaciones con canal `correo` o `ambos`, sin enviar, con menos de 3 intentos y cliente con correo → reintenta; cada fallo suma un intento; al tercero, bitácora `fallo_correo` (entidad `notificacion`). El primer intento es el envío inicial.

## R-07 · Mis notificaciones (RF-MON-08)

- **Decisión**: `GET /usuarios/me/notificaciones?leida&page&limit` (`notificaciones.ver`), la más reciente primero, con `meta.noLeidas`; `PATCH /notificaciones/:id/lectura` (`notificaciones.editar`): solo las propias (otra → 404, sin revelar que existe).

## R-08 · Interfaz

- **Decisión**: el encabezado de todas las páginas internas lleva dos campanas (`organism-notification-bell` de la maqueta), ocultas sin permiso. Como la plantilla no puede llamar a la API, cada página carga además `js/views/campanas.view.js` (nivel página), que conecta el organismo `organismos/campana.js` con los servicios y refresca el contador cada 60 s. Páginas nuevas: `alertas.html` y `notificaciones.html`. Movimientos muestra la lectura pendiente de la puerta elegida (consulta cada 5 s) con «Usar placa».

## R-09 · Pruebas

- **Decisión**: Jest con el reloj fijado y el correo en memoria (con `usarTransporte` para simular fallos). Postman con la clave de desarrollo en `local.postman_environment.json` y lecturas en una puerta de la semilla.
