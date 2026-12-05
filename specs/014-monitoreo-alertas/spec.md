# Especificación de la funcionalidad: Monitoreo, placas y alertas

**Rama**: `014-monitoreo-alertas`

**Creada**: 2026-11-27

**Estado**: Borrador

**Entrada**: descripción de la usuaria: "014-monitoreo-alertas — Módulo Monitoreo, placas y alertas del Sistema de Gestión de Parqueadero (Parking Lot ABC), según SRS v2.0 §4.14, Apéndice B.1 §4.14, modelo 6.1 §4.14 e historias HU-59..HU-62."

**Fuentes de verdad**: SRS v2.0 §4.14 (RF-MON-01 … RF-MON-08), §5.3 (RNF-SEG-04, RNF-SEG-07), §5.5 (RN-29), Apéndice B.1 §4.14, modelo 6.1 §4.14 (*LecturaPlaca*, *Alerta*, *Notificacion*); historias HU-59 … HU-62.

**Depende de**: `007-control-ingreso-salida` (entradas, salidas y rechazos), `009-facturacion-pagos` (facturas y alerta «sin tarifa»), `010-membresias`, `012-reservas` (avisos al cliente), `013-incidencias` (alerta de incidencia). **La usa**: `015-reportes-indicadores`.

## Clarifications

### Session 2026-11-27

La usuaria indicó resolver cada pregunta según los documentos entregados. Cada respuesta cita su fuente.

- Q: ¿Cómo se autentica el servicio de reconocimiento? → A: Con una clave de integración en el encabezado `X-Clave-Integracion`, que es un parámetro del servidor (no un usuario ni un token de sesión). Sin la clave o con una clave errada responde 401. *Fuente:* RF-MON-01, criterio 3 de HU-59, RNF-SEG-03.
- Q: ¿Qué es una lectura dudosa y qué se le exige al operador? → A: La que llega con confianza menor al umbral configurado (85 % por defecto, RN-29). Queda marcada como dudosa, genera una alerta y, para usarla en una entrada o salida, el operador debe corregir la placa o confirmarla expresamente; sin esa confirmación el sistema responde 409. *Fuente:* RF-MON-03, RN-29, criterio 2 de HU-59.
- Q: ¿Cómo llega la placa «precargada» a la puerta? → A: La pantalla de Movimientos consulta cada pocos segundos las lecturas pendientes de la puerta elegida y muestra la más reciente con su confianza; el operador la usa en la entrada o en la salida. Al registrar el movimiento con esa lectura, la lectura queda confirmada y ligada al movimiento; una lectura errónea se puede descartar `[Propuesta]`. *Fuente:* RF-MON-02, criterio 1 de HU-59, B.1 (`GET /lecturas-placa?puerta&estado=pendiente`).
- Q: ¿Qué eventos generan alerta y cómo se evitan repeticiones? → A: Rechazo por pico y placa (una por intento), incidencia (una por incidencia, spec 013), salida sin tarifa (una sin leer por movimiento, spec 009), ocupación de un tipo de vehículo mayor al 90 % en un parqueadero (una sin leer por parqueadero y tipo), permanencia de más de 24 horas (una por movimiento) y lectura dudosa (una por lectura). La permanencia la revisa un proceso que corre cada minuto. *Fuente:* RF-MON-04, criterio 1 de HU-60.
- Q: ¿Cómo ve el Administrador las alertas? → A: Con una campana en el encabezado que muestra cuántas hay sin leer y las más recientes, y con la bandeja completa (de la más reciente a la más antigua, filtro de leídas). Cada alerta trae el enlace al registro relacionado (la incidencia, la pantalla de Movimientos o la de Celdas) y se puede marcar como leída. *Fuente:* RF-MON-05, criterios 2 y 3 de HU-60.
- Q: ¿Qué se le notifica al cliente y cuándo? → A: La confirmación, cancelación y vencimiento de sus reservas (spec 012), el aviso de renovación 5 días antes de que venza su membresía (proceso diario, una sola vez por membresía) y la emisión de cada factura a su nombre con el PDF por correo (también las de membresía). *Fuente:* RF-MON-06, criterios de HU-61.
- Q: ¿Cómo son los reintentos del correo? → A: Cada notificación con correo se intenta enviar al crearse; si falla, un proceso que corre cada minuto la reintenta hasta completar 3 intentos. Si los 3 fallan, la notificación queda solo en la aplicación y el fallo se registra en la bitácora. *Fuente:* RF-MON-07, criterio 4 de HU-61.
- Q: ¿Quién ve las notificaciones? → A: Cada usuario ve solo las suyas (`GET /usuarios/me/notificaciones`), de la más reciente a la más antigua, con el número de no leídas; marcar como leída una ajena responde 404. La campana de notificaciones está en el encabezado de todos los roles con `notificaciones.ver`. *Fuente:* RF-MON-08, criterios de HU-62.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia de usuario 1 - Recibir la placa leída por reconocimiento automático (Prioridad: P3) — HU-59

Como Operador, quiero que la placa leída por la cámara llegue precargada a la pantalla de entrada o salida, para agilizar el acceso y evitar errores de digitación.

**Por qué esta prioridad**: es una ayuda (Baja en el SRS); la operación funciona sin cámara.

**Prueba independiente**: la lectura de ABC123 al 95 % en la puerta «Carrera 43» aparece pendiente para esa puerta y la entrada con ella la confirma; la de 70 % queda dudosa y exige confirmación; sin clave da 401.

**Escenarios de aceptación**:

1. **Dado** que el servicio de reconocimiento envía la placa ABC123 con 95 % de confianza por la puerta «Carrera 43», **cuando** la recibe el sistema, **entonces** la pantalla de esa puerta muestra la placa precargada para confirmar la entrada o la salida. *(RF-MON-01, RF-MON-02)*
2. **Dado** una lectura con 70 % de confianza, **cuando** llega, **entonces** el sistema la marca como dudosa y exige que el operador la corrija o confirme. *(RF-MON-03, RN-29)*
3. **Dado** una petición sin la clave de integración válida, **cuando** llega al endpoint de lecturas, **entonces** el sistema la rechaza (401). *(RF-MON-01)*

---

### Historia de usuario 2 - Generar alertas para el administrador (Prioridad: P1) — HU-60

Como Administrador, quiero recibir alertas de eventos relevantes de la operación, para reaccionar a tiempo ante riesgos y problemas.

**Por qué esta prioridad**: concentra los avisos que ya generan las specs anteriores.

**Prueba independiente**: un rechazo por pico y placa, una incidencia, una ocupación de más del 90 % y un vehículo con 24 horas dentro crean alertas; la bandeja las muestra de la más reciente a la más antigua y se marcan como leídas; la de incidencia enlaza a su detalle.

**Escenarios de aceptación**:

1. **Dado** que se rechaza una entrada por pico y placa, se registra una incidencia, la ocupación de un tipo supera el 90 % o un vehículo cumple 24 horas dentro, **cuando** ocurre el evento, **entonces** el sistema crea una alerta visible en el icono de alertas del Administrador. *(RF-MON-04)*
2. **Dado** alertas no leídas, **cuando** abro la bandeja de alertas, **entonces** las veo de la más reciente a la más antigua y puedo marcarlas como leídas. *(RF-MON-05)*
3. **Dado** una alerta de incidencia, **cuando** la selecciono, **entonces** el sistema me lleva al detalle de la incidencia. *(RF-MON-05)*

---

### Historia de usuario 3 - Notificar a los clientes (Prioridad: P2) — HU-61

Como Cliente, quiero recibir notificaciones por correo y en la aplicación sobre mis reservas, membresía y facturas, para estar al tanto de lo que pasa con mis servicios.

**Por qué esta prioridad**: completa los avisos al cliente.

**Prueba independiente**: la reserva confirmada deja correo y notificación; la membresía a 5 días recibe el aviso una vez; la factura llega en PDF; con el correo caído, tras 3 intentos queda solo en la aplicación y el fallo en la bitácora.

**Escenarios de aceptación**:

1. **Dado** que se confirma, vence o cancela mi reserva, **cuando** ocurre el evento, **entonces** recibo un correo y una notificación en la aplicación. *(RF-MON-06)*
2. **Dado** que mi membresía vence en 5 días, **cuando** corre el proceso diario, **entonces** recibo el aviso de renovación. *(RF-MON-06)*
3. **Dado** que se emite una factura a mi nombre, **cuando** se genera, **entonces** recibo la factura en PDF por correo. *(RF-MON-06)*
4. **Dado** que el envío de correo falla, **cuando** el sistema reintenta 3 veces sin éxito, **entonces** la notificación queda solo en la aplicación y se registra el fallo. *(RF-MON-07)*

---

### Historia de usuario 4 - Consultar mis notificaciones (Prioridad: P3) — HU-62

Como Cliente, quiero ver mis notificaciones en la aplicación, para revisar avisos que no vi en el correo.

**Por qué esta prioridad**: consulta complementaria (Baja en el SRS).

**Prueba independiente**: las notificaciones salen de la más reciente a la más antigua con el número de no leídas; al abrir una queda leída; la de otro usuario no se puede marcar.

**Escenarios de aceptación**:

1. **Dado** notificaciones recibidas, **cuando** abro Notificaciones, **entonces** las veo de la más reciente a la más antigua con indicador de no leídas. *(RF-MON-08)*
2. **Dado** una notificación, **cuando** la abro, **entonces** queda marcada como leída. *(RF-MON-08)*

---

### Casos borde

- **Lectura en otra puerta**: una lectura solo se usa en un movimiento de su misma puerta (422).
- **Lectura ya usada**: una lectura confirmada o descartada no se vuelve a usar (409).
- **Ocupación**: se cuenta sobre las celdas no inhabilitadas del tipo; si baja del 90 % y vuelve a subir después de leer la alerta anterior, se crea una nueva.
- **Cliente sin correo**: la notificación queda solo en la aplicación, sin intentos de envío.
- **Servidor reiniciado**: el aviso de membresía no se repite el mismo día.

## Requisitos *(obligatorio)*

### Requisitos funcionales

- **FR-001** (RF-MON-01): El sistema DEBE recibir lecturas (placa, confianza 0–100, puerta, fecha y hora opcional, imagen opcional) autenticadas con la clave de integración.
- **FR-002** (RF-MON-02): El sistema DEBE listar las lecturas pendientes por puerta y permitir usar una lectura al registrar la entrada o la salida de esa puerta, que queda confirmada con su movimiento; y descartar una lectura errónea.
- **FR-003** (RF-MON-03, RN-29): El sistema DEBE marcar como dudosas las lecturas con confianza menor al umbral (85 %) y exigir la confirmación del operador para usarlas.
- **FR-004** (RF-MON-04): El sistema DEBE generar alertas para el Administrador por rechazos de pico y placa, incidencias, ocupación mayor al 90 % por tipo, permanencias de más de 24 horas, salidas sin tarifa y lecturas dudosas, sin duplicarlas.
- **FR-005** (RF-MON-05): El sistema DEBE mostrar las alertas en una bandeja (la más reciente primero) con el número de no leídas, el enlace al registro relacionado y la opción de marcarlas como leídas.
- **FR-006** (RF-MON-06): El sistema DEBE notificar al cliente (correo y aplicación) sus reservas, el vencimiento próximo de su membresía 5 días antes y la emisión de sus facturas con el PDF.
- **FR-007** (RF-MON-07): El sistema DEBE reintentar el correo fallido hasta 3 intentos, conservar la notificación en la aplicación y registrar el fallo.
- **FR-008** (RF-MON-08): El sistema DEBE mostrar a cada usuario sus notificaciones (la más reciente primero) con el número de no leídas y permitir marcarlas como leídas.
- **FR-009** (RNF-SEG-04, RNF-SEG-07): Permisos `lecturas.ver` (Administrador y Operador), `alertas.ver` y `alertas.editar` (Administrador), `notificaciones.ver` y `notificaciones.editar` (todos los roles); bitácora del descarte de lecturas y de los fallos de correo.

### Entidades clave

- **Lectura de placa** (6.1): placa leída, confianza, puerta, fecha y hora, imagen, estado (pendiente, confirmada, descartada) y movimiento.
- **Alerta** (6.1): tipo, mensaje, referencia al registro, fecha y si está leída.
- **Notificación** (6.1): usuario, tipo, título, mensaje, canal, si se envió, intentos de envío, si está leída y fecha.

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: Una placa leída aparece en la pantalla de su puerta en menos de 5 segundos.
- **SC-002**: El 100 % de los eventos de riesgo de prueba generan exactamente una alerta.
- **SC-003**: Ninguna notificación de prueba se pierde: con el correo caído, queda en la aplicación con 3 intentos registrados.
- **SC-004**: Cada escenario de aceptación de HU-59 a HU-62 tiene su prueba automatizada y su caso en la colección de pruebas (RNF-CAL-03).

## Supuestos

- **Parámetros**: `CLAVE_INTEGRACION_PLACAS` (en desarrollo y pruebas hay una por defecto; en producción es obligatoria para usar el endpoint) y `LECTURA_UMBRAL_CONFIANZA` (85).
- **Imagen de la lectura**: el servicio envía la URL de la imagen que guarda la cámara; el sistema no recibe el archivo.
- **Semilla**: sin lecturas, alertas ni notificaciones.
- **Pantallas**: campanas de Alertas y Notificaciones en el encabezado; Alertas (bandeja del Administrador); Notificaciones (bandeja de cada usuario); la lectura precargada en Movimientos.
