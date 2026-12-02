# Especificación de la funcionalidad: Reportes e indicadores

**Rama**: `015-reportes-indicadores`

**Creada**: 2026-11-28

**Estado**: Borrador

**Entrada**: descripción de la usuaria: "015-reportes-indicadores — Módulo Reportes e indicadores del Sistema de Gestión de Parqueadero (Parking Lot ABC), según SRS v2.0 §4.15, Apéndice B.1 §4.15 e historias HU-63..HU-66."

**Fuentes de verdad**: SRS v2.0 §4.15 (RF-REP-01 … RF-REP-14), §5.3 (RNF-SEG-04, RNF-PRI-02), §5.5 (RN-30), Apéndice B.1 §4.15; historias HU-63 … HU-66.

**Depende de**: `002-gestion-usuarios`, `005-vehiculos`, `006-pico-y-placa`, `007-control-ingreso-salida`, `009-facturacion-pagos`, `010-membresias`, `013-incidencias`. No agrega tablas: lee las de esas specs.

## Clarifications

### Session 2026-11-28

La usuaria indicó resolver cada pregunta según los documentos entregados. Cada respuesta cita su fuente.

- Q: ¿Quién accede? → A: Quien tenga `reportes.ver` (listados y reportes) e `indicadores.ver` (tablero); exportar a CSV o PDF exige además `reportes.exportar`. En la semilla, el Administrador tiene los tres; el Operador y el Cliente reciben 403. *Fuente:* RN-30, RF-REP-05, criterio 5 de HU-63, semilla de permisos.
- Q: ¿Qué se excluye? → A: Los movimientos anulados no cuentan en entradas, salidas, ocupación, celdas y vehículos frecuentes ni horas pico; las facturas anuladas no suman en ingresos y se listan aparte. *Fuente:* RN-30, RF-REP-11, criterio 2 de HU-65.
- Q: ¿Cómo se filtra el periodo? → A: Con `desde` y `hasta` (`AAAA-MM-DD`, hora de Bogotá, ambos días incluidos), obligatorios en los reportes por rango y con un máximo de 366 días (92 para horas pico); `fecha` en los reportes de un día (hoy por defecto). Los listados en JSON se paginan; la exportación incluye todas las filas (hasta 10.000). *Fuente:* RF-REP-03, RF-REP-04, RF-REP-08..10, RNF-REN-02.
- Q: ¿Qué datos lleva cada listado? → A: Usuarios: todos los datos excepto los de autenticación (sin contraseña, tokens ni intentos). Vehículos: placa, tipo, marca, modelo, color, estado y propietario. Entradas y salidas: fecha, hora, placa, puerta y celda (las salidas también el tiempo de estadía). Incidencias: código, tipo, vehículo, fecha y estado. *Fuente:* RF-REP-01..04, criterios 1–4 de HU-63, RNF-PRI-02.
- Q: ¿Cómo se calculan los reportes de uso? → A: «Vehículos restringidos»: los vehículos activos cuya placa cae en la restricción de pico y placa de ese día (por su tipo y dígito), con el total y los intentos de ingreso rechazados ese día. «Ocupación diaria»: por tipo, las celdas distintas que tuvieron al menos un vehículo ese día sobre las celdas no inhabilitadas. «Más usadas» y «Frecuentes»: el top 10 por número de movimientos con las horas acumuladas. «Horas pico»: para cada día de la semana y hora, el promedio de vehículos dentro (a la media hora) y su porcentaje sobre las celdas no inhabilitadas. *Fuente:* RF-REP-06..09, criterios de HU-64.
- Q: ¿Qué es el reporte financiero? → A: Las facturas emitidas en el rango: total, número de facturas, ticket promedio (total ÷ número) y distribución por método de pago, tipo de vehículo y concepto (servicio = factura de una liquidación, membresía = factura de un plan); las anuladas, aparte. El CSV tiene una fila por factura con número, fecha, concepto, método, valor y estado. *Fuente:* RF-REP-10..12, criterios de HU-65.
- Q: ¿Qué muestra el tablero y qué periodos tiene? → A: Ocupación actual por tipo (siempre «ahora»), y para el periodo elegido: entradas, salidas, ingresos, tiempo promedio de estadía de las salidas; además los ingresos de hoy y del mes en curso, las membresías activas y las incidencias abiertas. Periodos: hoy, semana (lunes a domingo actual), mes actual y mes anterior; sin datos, todo en 0. Es la página de Inicio del Administrador. *Fuente:* RF-REP-13, RF-REP-14, criterios de HU-66.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia de usuario 1 - Generar reportes operativos (Prioridad: P1) — HU-63

Como Administrador, quiero generar los listados de usuarios, vehículos con propietario, entradas, salidas e incidencias, para conocer el estado general de la operación y tomar decisiones.

**Por qué esta prioridad**: son los listados base (Alta en el SRS).

**Prueba independiente**: el listado de usuarios no trae la contraseña y se exporta a CSV y PDF; vehículos con propietario; entradas y salidas del rango con fecha, hora, placa, puerta y celda; incidencias con código, tipo, vehículo, fecha y estado; el Operador recibe 403.

**Escenarios de aceptación**:

1. **Dado** que abro Reportes › Operativos y elijo «Usuarios», **cuando** genero, **entonces** veo todos los usuarios con todos sus datos (excepto la contraseña) y puedo exportarlos a CSV y PDF. *(RF-REP-01, RF-REP-05)*
2. **Dado** el reporte «Vehículos», **cuando** genero, **entonces** veo cada vehículo con sus datos y su propietario. *(RF-REP-02)*
3. **Dado** los reportes «Entradas» y «Salidas» con un rango de fechas, **cuando** genero, **entonces** veo fecha, hora, placa, puerta y celda de cada registro del periodo. *(RF-REP-03)*
4. **Dado** el reporte «Incidencias» con un rango de fechas, **cuando** genero, **entonces** veo código, tipo, vehículo, fecha y estado. *(RF-REP-04)*
5. **Dado** que soy Operador o Cliente, **cuando** intento acceder a Reportes, **entonces** el sistema responde 403. *(RF-REP-05, RN-30)*

---

### Historia de usuario 2 - Generar reportes de ocupación y uso (Prioridad: P2) — HU-64

Como Administrador, quiero generar reportes de pico y placa, ocupación diaria, celdas más usadas, vehículos frecuentes y horas pico, para identificar patrones de uso y optimizar la operación.

**Por qué esta prioridad**: análisis (Media en el SRS).

**Prueba independiente**: un lunes salen los vehículos con pico y placa y los rechazos; la ocupación diaria da celdas y porcentaje por tipo; el top 10 ordena por movimientos con horas; las horas pico dan una tabla de 7 × 24.

**Escenarios de aceptación**:

1. **Dado** una fecha, **cuando** genero «Vehículos restringidos», **entonces** veo el total y la lista de vehículos registrados cuya placa tiene restricción ese día y los intentos de ingreso rechazados. *(RF-REP-06)*
2. **Dado** una fecha, **cuando** genero «Celdas ocupadas por día», **entonces** veo cuántas celdas se ocuparon por tipo de vehículo y el porcentaje de ocupación. *(RF-REP-07)*
3. **Dado** un rango de fechas, **cuando** genero «Celdas más usadas» y «Vehículos frecuentes», **entonces** veo el top 10 por número de movimientos y horas acumuladas. *(RF-REP-08)*
4. **Dado** un rango de fechas, **cuando** genero «Horas y días pico», **entonces** veo la ocupación promedio por día de la semana y por hora en una tabla de calor. *(RF-REP-09)*

---

### Historia de usuario 3 - Generar el reporte financiero (Prioridad: P1) — HU-65

Como Administrador, quiero ver los ingresos por periodo, método de pago, tipo de vehículo y concepto (servicio o membresía), para analizar el rendimiento financiero del parqueadero.

**Por qué esta prioridad**: Alta en el SRS.

**Prueba independiente**: total, número de facturas, ticket promedio y las tres distribuciones; la anulada no suma y sale aparte; el CSV tiene una fila por factura.

**Escenarios de aceptación**:

1. **Dado** un rango de fechas, **cuando** genero el reporte financiero, **entonces** veo el total de ingresos, el número de servicios, el ticket promedio y la distribución por método de pago, tipo de vehículo y concepto. *(RF-REP-10)*
2. **Dado** facturas anuladas en el periodo, **cuando** genero el reporte, **entonces** no suman al total y se listan aparte. *(RF-REP-11)*
3. **Dado** el reporte, **cuando** lo exporto a CSV, **entonces** el archivo contiene una fila por factura con número, fecha, concepto, método y valor. *(RF-REP-12)*

---

### Historia de usuario 4 - Consultar el tablero de indicadores (Prioridad: P2) — HU-66

Como Administrador, quiero ver en un tablero los indicadores clave del día y del mes, para medir el desempeño de la operación de un vistazo.

**Por qué esta prioridad**: síntesis de lo anterior (Media en el SRS).

**Prueba independiente**: el tablero trae los 8 indicadores; con «mes anterior» se recalculan; sin movimientos, todo en 0.

**Escenarios de aceptación**:

1. **Dado** que abro Inicio como Administrador, **cuando** carga el tablero, **entonces** veo ocupación actual por tipo, entradas y salidas del día, ingresos del día y del mes, tiempo promedio de estadía, membresías activas e incidencias abiertas. *(RF-REP-13)*
2. **Dado** el tablero, **cuando** cambio el periodo a «mes anterior», **entonces** los indicadores se recalculan para ese periodo. *(RF-REP-14)*
3. **Dado** que no hay movimientos en el periodo, **cuando** consulto, **entonces** los indicadores muestran 0 sin errores. *(RF-REP-14)*

---

### Casos borde

- **Rango invertido o muy largo**: `hasta` antes de `desde` o más de 366 días (92 en horas pico) → 422.
- **Sin datos**: los reportes devuelven listas vacías y totales en 0; el PDF dice «Sin datos para el periodo».
- **Vehículo dentro**: en «frecuentes» y «más usadas» cuenta el tiempo hasta ahora.
- **CSV**: separador «;» y BOM (Excel en español), sin fórmulas al abrirlo (spec 002).

## Requisitos *(obligatorio)*

### Requisitos funcionales

- **FR-001** (RF-REP-01..04): El sistema DEBE generar los listados de usuarios (sin datos de autenticación), vehículos con propietario, entradas y salidas por rango (fecha, hora, placa, puerta, celda) e incidencias por rango (código, tipo, vehículo, fecha, estado).
- **FR-002** (RF-REP-05, RF-REP-12): El sistema DEBE exportar cada reporte a CSV y PDF con `formato=csv|pdf` (permiso `reportes.exportar`).
- **FR-003** (RF-REP-06): El sistema DEBE listar los vehículos registrados con pico y placa en una fecha, su total y los intentos de ingreso rechazados.
- **FR-004** (RF-REP-07): El sistema DEBE dar, por tipo de vehículo, las celdas ocupadas en una fecha y el porcentaje de ocupación.
- **FR-005** (RF-REP-08): El sistema DEBE dar el top 10 de celdas y de vehículos por número de movimientos, con horas acumuladas, en un rango.
- **FR-006** (RF-REP-09): El sistema DEBE dar la ocupación promedio por día de la semana y por hora en un rango.
- **FR-007** (RF-REP-10, RF-REP-11): El sistema DEBE dar los ingresos del rango (total, número, promedio y distribución por método, tipo de vehículo y concepto) sin las facturas anuladas, que se listan aparte.
- **FR-008** (RF-REP-13, RF-REP-14): El sistema DEBE mostrar el tablero de indicadores para hoy, semana, mes actual o mes anterior, con 0 cuando no hay datos.
- **FR-009** (RN-30, RNF-SEG-04): Solo con `reportes.ver`, `reportes.exportar` e `indicadores.ver` (Administrador en la semilla); los movimientos y facturas anulados no cuentan.

### Entidades clave

- Sin entidades nuevas: los reportes leen **Usuario**, **Vehículo**, **Movimiento**, **Celda**, **Restricción de placa**, **Ingreso rechazado**, **Factura**, **Pago**, **Membresía** e **Incidencia**.

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: Cada reporte de un mes responde en menos de 3 segundos con los datos de prueba.
- **SC-002**: El 100 % de los totales de prueba excluyen los movimientos y las facturas anulados.
- **SC-003**: Ningún listado ni archivo exportado contiene datos de autenticación.
- **SC-004**: Cada escenario de aceptación de HU-63 a HU-66 tiene su prueba automatizada y su caso en la colección de pruebas (RNF-CAL-03).

## Supuestos

- **Zona horaria**: todos los días y horas son de Bogotá.
- **Semilla**: no cambia; los reportes leen los datos que generan las demás specs.
- **Pantallas**: Reportes (Operativos, Ocupación y uso, Financiero) e Inicio › Tablero del administrador.
