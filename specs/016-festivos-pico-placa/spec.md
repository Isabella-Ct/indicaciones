# Especificación de la funcionalidad: Festivos para el pico y placa (API externa Nager.Date)

**Rama**: `016-festivos-pico-placa`

**Creada**: 2026-11-28

**Estado**: Borrador

**Entrada**: descripción de la usuaria: "016-festivos-pico-placa — consumo de la API externa Nager.Date para que el pico y placa no aplique en los festivos de Colombia (TBD-03), según la rúbrica de entrega."

**Fuentes de verdad**: rúbrica de entrega (spec 016 de consumo de una API externa), `CLAUDE.md` §0 (Nager.Date, TBD-03; 502/503/504 para la API externa), SRS v2.0 §4.6 (RF-PYP-01..05, RN-13), TBD-03 («calendario vigente de pico y placa en Medellín: dígitos por día, horario, excepciones»), §5.3 (RNF-SEG-04, RNF-SEG-07). El SRS no trae historias para esta spec: las tres de abajo son `[Propuesta]` y se numeran a continuación de la HU-66.

**Depende de**: `006-pico-y-placa` (restricciones y su evaluación), `007-control-ingreso-salida` (entrada con pico y placa), `015-reportes-indicadores` (vehículos restringidos).

**API externa**: Nager.Date (`https://date.nager.at/api/v3/PublicHolidays/{año}/CO`), pública y sin clave; devuelve los festivos nacionales de Colombia (fecha, nombre local, tipos).

## Clarifications

### Session 2026-11-28

La usuaria indicó resolver cada pregunta según los documentos entregados. Cada respuesta cita su fuente.

- Q: ¿Qué cambia en el pico y placa? → A: En un festivo activo no hay pico y placa: la entrada no se rechaza, el aviso de hoy dice «Festivo: sin pico y placa» y el reporte de vehículos restringidos de ese día sale vacío con la indicación del festivo. *Fuente:* TBD-03 (excepciones del calendario), RN-13, CLAUDE.md §0.
- Q: ¿Cómo se obtienen los festivos? → A: Se sincronizan desde Nager.Date por año: solo los nacionales (`global`) de tipo `Public`. La sincronización agrega los que faltan, actualiza el nombre de los que ya están y no toca los festivos manuales ni los que el Administrador desactivó. Se hace a pedido del Administrador y, automáticamente, al iniciar el servidor y cada día si el año en curso (o el siguiente, desde diciembre) no tiene festivos. *Fuente:* rúbrica (consumo de API externa), CLAUDE.md §0.
- Q: ¿Qué pasa si Nager.Date falla? → A: Nada se borra ni se cambia y se responde con el error de la API externa: 504 si no contesta a tiempo (5 s), 503 si no está disponible (sin red o error 5xx) y 502 si la respuesta no tiene el formato esperado; el fallo queda en la bitácora. El pico y placa sigue funcionando con los festivos ya guardados (y con la semilla de 2026 y 2027). *Fuente:* CLAUDE.md §0 (502/503/504 para la API externa), RNF-SEG-07.
- Q: ¿Se pueden ajustar a mano? → A: Sí: el Administrador agrega un día sin pico y placa (por ejemplo, un día cívico local, con nombre) y activa o desactiva cualquier festivo (desactivado, vuelve a aplicar el pico y placa). No se borran. *Fuente:* TBD-03 (excepciones definidas por el Administrador), RNF-SAF-02.
- Q: ¿Quién puede qué? → A: Se usan los permisos de pico y placa de la spec 006: consultar con `restricciones.ver`; sincronizar y agregar con `restricciones.crear`; activar o desactivar con `restricciones.cambiar_estado`. En la semilla, el Operador y el Cliente consultan y el Administrador hace todo. *Fuente:* RN-02, semilla de permisos de la spec 006.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia de usuario 1 - Sincronizar los festivos desde Nager.Date (Prioridad: P1) — HU-67 `[Propuesta]`

Como Administrador, quiero traer los festivos de Colombia de un año desde Nager.Date, para no cargarlos a mano y que el pico y placa los respete.

**Por qué esta prioridad**: es el consumo de la API externa que pide la rúbrica.

**Prueba independiente**: la sincronización de 2027 guarda los 19 festivos nacionales; repetirla no los duplica; sin respuesta de Nager.Date da 504 sin tocar los guardados; con una respuesta mal formada, 502.

**Escenarios de aceptación**:

1. **Dado** que sincronizo el año 2027, **cuando** Nager.Date responde, **entonces** se guardan sus festivos nacionales con fecha y nombre y veo cuántos se agregaron y cuántos se actualizaron.
2. **Dado** que ya están sincronizados, **cuando** sincronizo de nuevo, **entonces** no se duplican y los manuales y desactivados no cambian.
3. **Dado** que Nager.Date no contesta a tiempo, no está disponible o responde con un formato inesperado, **cuando** sincronizo, **entonces** el sistema responde 504, 503 o 502, no cambia los festivos guardados y registra el fallo.
4. **Dado** que soy Operador, **cuando** intento sincronizar, **entonces** el sistema responde 403; un año fuera de 2000–2100 da 422.

---

### Historia de usuario 2 - No aplicar el pico y placa en festivos (Prioridad: P1) — HU-68 `[Propuesta]`

Como Operador, quiero que el pico y placa no se aplique en los festivos, para no rechazar vehículos un día sin restricción.

**Por qué esta prioridad**: es el efecto en la operación.

**Prueba independiente**: el lunes festivo 12/10/2026 a las 08:00, un carro terminado en 6 entra; el aviso de hoy dice «Festivo»; el lunes 5/10, el mismo carro se rechaza.

**Escenarios de aceptación**:

1. **Dado** un festivo activo que cae en un día con pico y placa, **cuando** entra un vehículo con el dígito restringido dentro de la franja, **entonces** la entrada se registra.
2. **Dado** un festivo, **cuando** consulto el pico y placa de hoy, **entonces** veo «Festivo: sin pico y placa» con el nombre del festivo.
3. **Dado** un festivo desactivado o un día hábil, **cuando** entra el vehículo restringido, **entonces** se rechaza como en la spec 006.

---

### Historia de usuario 3 - Administrar los festivos (Prioridad: P2) — HU-69 `[Propuesta]`

Como Administrador, quiero ver los festivos de un año, agregar días sin pico y placa y activar o desactivar festivos, para ajustar el calendario a las decisiones de la ciudad.

**Por qué esta prioridad**: ajustes ocasionales.

**Prueba independiente**: el listado de 2026 trae los de Nager.Date; agrego un día cívico y aplica; desactivo un festivo y vuelve el pico y placa.

**Escenarios de aceptación**:

1. **Dado** un año, **cuando** consulto los festivos, **entonces** los veo por fecha con su nombre, su origen (Nager.Date o manual) y su estado.
2. **Dado** que agrego un día sin pico y placa con su nombre, **cuando** guardo, **entonces** queda activo como manual; una fecha repetida da 409.
3. **Dado** un festivo, **cuando** lo desactivo, **entonces** ese día vuelve a aplicar el pico y placa; al activarlo, deja de aplicar.

---

### Casos borde

- **Año sin festivos guardados**: el pico y placa aplica todos los días hábiles hasta que se sincronice.
- **Nager.Date cambia un nombre**: la sincronización actualiza el nombre, no la fecha ni el estado.
- **Fecha que Nager.Date ya no trae**: se conserva (no se borra) y el Administrador puede desactivarla.
- **Festivo en fin de semana**: se guarda igual; no cambia nada porque ese día no hay restricción en la semilla.

## Requisitos *(obligatorio)*

### Requisitos funcionales

- **FR-001** (rúbrica, TBD-03): El sistema DEBE sincronizar por año los festivos nacionales de Colombia desde Nager.Date, sin duplicar y sin tocar los manuales ni los desactivados, a pedido y automáticamente si el año no tiene festivos.
- **FR-002** (CLAUDE.md §0): El sistema DEBE responder 504 si Nager.Date no contesta en 5 s, 503 si no está disponible y 502 si la respuesta no es válida, sin cambiar los datos y registrando el fallo.
- **FR-003** (RN-13, TBD-03): El sistema NO DEBE aplicar el pico y placa en un festivo activo (entrada, aviso de hoy y reporte de restringidos).
- **FR-004** (TBD-03): El sistema DEBE listar los festivos de un año y permitir agregar días manuales (fecha única) y activar o desactivar cualquiera.
- **FR-005** (RNF-SEG-04, RNF-SEG-07): Permisos `restricciones.ver`, `restricciones.crear` y `restricciones.cambiar_estado`; bitácora de la sincronización (y de sus fallos), los manuales y los cambios de estado.

### Entidades clave

- **Festivo** `[Propuesta]`: fecha (única), nombre, origen (Nager.Date o manual) y estado (activo o inactivo).

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: Una sincronización de un año termina en menos de 6 segundos (5 s de espera máxima de la API externa).
- **SC-002**: El 100 % de las entradas de prueba en festivos activos no se rechazan por pico y placa, y las de días hábiles sí.
- **SC-003**: Ninguna falla de la API externa en las pruebas cambia o borra festivos guardados.
- **SC-004**: Cada escenario de aceptación de HU-67 a HU-69 tiene su prueba automatizada y su caso en la colección de pruebas (RNF-CAL-03).

## Supuestos

- **Semilla**: los 38 festivos nacionales de 2026 y 2027 obtenidos de Nager.Date el 28/11/2026 (así el sistema funciona sin red).
- **Parámetros**: `NAGER_URL` (`https://date.nager.at/api/v3`) y `NAGER_TIEMPO_ESPERA_MS` (5000).
- **Pantallas**: Configuración › Pico y placa › Festivos.
