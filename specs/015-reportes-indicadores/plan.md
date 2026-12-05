# Plan de implementación: Reportes e indicadores

**Rama**: `015-reportes-indicadores` | **Fecha**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Entrada**: especificación de `specs/015-reportes-indicadores/spec.md`

## Resumen

Reportes e indicadores (HU-63 a HU-66; RF-REP-01 a RF-REP-14; RN-30). Abarca los 12 endpoints de B.1 §4.15:
- **Listados operativos:** usuarios, vehículos, entradas, salidas e incidencias.
- **Ocupación y uso:** restringidos por pico y placa, ocupación diaria, celdas y vehículos más usados y horas pico.
- **Financiero:** ingresos con sus distribuciones; las facturas anuladas aparte.
- **Tablero** de indicadores por periodo.

Todos se exportan a CSV y PDF. En el frontend: Reportes (tres pestañas) y el Tablero del Administrador como su Inicio. Sin cambios de esquema. Decisiones en [research.md](research.md).

## Contexto técnico

**Lenguaje/Versión**: JavaScript (ES2022) en CommonJS sobre Node.js 20 LTS

**Dependencias principales**: las existentes (`pdfkit`, `utils/csv.js`); sin dependencias nuevas.

**Almacenamiento**: MySQL 8, solo lectura.

**Pruebas**: Jest + Supertest (`tests/integration/{reportes,indicadores}.test.js`, `tests/unit/reportes.reglas.test.js`) con el reloj fijado; Postman/Newman (`casos/015-reportes-indicadores.js`).

**Plataforma objetivo / Tipo de proyecto**: los mismos.

**Metas de rendimiento**: SC-001 (< 3 s por reporte de un mes); consultas con índices existentes por fechas y estados; tope de 10.000 filas exportadas y de 92 días en horas pico.

**Restricciones**: RN-30 (solo con permiso; sin anulados), RNF-PRI-02 (sin datos de autenticación), hora de Bogotá.

**Escala/Alcance**: miles de movimientos por mes.

## Verificación de la constitución (Constitution Check)

*COMPUERTA: pasa antes de la fase 0 y se vuelve a verificar después del diseño.*

| Principio | Cumplimiento en 015 | Estado |
|---|---|---|
| I. La especificación manda | 7 aclaraciones con su fuente; endpoints de B.1 tal cual | ✅ |
| II. Monolito por capas y REST | 1 módulo con capas; rutas de B.1; sobre `{ok}` o archivo | ✅ |
| III. Seguridad y privacidad | permisos por endpoint y para exportar; sin columnas de autenticación; CSV sin fórmulas | ✅ |
| IV. Integridad de datos | solo lectura; anulados excluidos | ✅ |
| V. Frontend vanilla y accesible (Atomic Design) | organismo `tabla-reporte` y molécula `mapa-calor` nuevos; KPI existentes en el tablero | ✅ |
| VI. Pruebas | escenario → Jest + Postman | ✅ |
| VII. Simplicidad | una forma común de reporte para JSON, CSV y PDF; sin dependencias | ✅ |

**Re-evaluación después de la fase 1**: sin violaciones. **COMPUERTA: PASA.**

## Estructura del proyecto

```text
backend/
├── backend/src/{routes,controllers,services,models}/ (reportes)  reportes.{routes,controller,service,model,validador,reglas,pdf}.js
├── docs/postman/casos/015-reportes-indicadores.js
└── tests/{unit/reportes.reglas.test.js, integration/{reportes,indicadores}.test.js}

frontend/
├── reportes.html · tablero.html
└── js/
    ├── services/reportes.service.js
    ├── views/{reportes, tablero}.view.js
    └── components/
        ├── organismos/tabla-reporte.js    # columnas y filas dinámicas desde <template>
        └── moleculas/mapa-calor.js        # 7 × 24 (organism-heatmap de la maqueta)
herramientas/paginas-015.js
```

## Fases

| Fase | Contenido |
|---|---|
| 1 · Preparación | sin cambios de esquema; nota en `CAMBIOS.md` |
| 2 · Fundacional | `reportes.reglas.js` + pruebas; exportación CSV/PDF común; middleware de exportar |
| 3 · US1 (P1) HU-63 | usuarios, vehículos, entradas, salidas, incidencias |
| 4 · US3 (P1) HU-65 | ingresos |
| 5 · US2 (P2) HU-64 | restringidos, ocupación diaria, top, horas pico |
| 6 · US4 (P2) HU-66 | indicadores |
| 7 · Interfaz | páginas, menú |
| 8 · Pulido | Postman 015, README, revisión de que todo esté en español |

## Matriz de trazabilidad

| HU | RF | RN | Endpoint | Servicio | Pruebas |
|---|---|---|---|---|---|
| HU-63 | RF-REP-01..05 | RN-30 | /reportes/usuarios, vehiculos, entradas, salidas, incidencias | `reportesService.*` | `HU-63 E1–E5` |
| HU-64 | RF-REP-06..09 | RN-30 | /reportes/restringidos, ocupacion-diaria, celdas-top, vehiculos-top, horas-pico | `reportesService.*` | `HU-64 E1–E4` |
| HU-65 | RF-REP-10..12 | RN-30 | /reportes/ingresos | `reportesService.ingresos` | `HU-65 E1–E3` |
| HU-66 | RF-REP-13, 14 | — | /indicadores | `reportesService.indicadores` | `HU-66 E1–E3` |

## Cumplimiento de RNF

| RNF | Cómo | Dónde |
|---|---|---|
| RNF-SEG-04 | `authorize('reportes.ver' / 'indicadores.ver')` y `reportes.exportar` para archivos | rutas |
| RNF-PRI-02 | columnas explícitas sin autenticación | `reporte.model` |
| RNF-CAL-03 | Postman 015 | `casos/015-reportes-indicadores.js` |

## Permisos del módulo

| Código | Operaciones | Roles en el seed |
|---|---|---|
| `reportes.ver` | GET /reportes/* | Administrador, Supervisor de turno, Auditor |
| `reportes.exportar` | `formato=csv|pdf` | Administrador, Auditor |
| `indicadores.ver` | GET /indicadores | Administrador, Auditor |

## Riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| Reportes lentos con rangos largos | tope de 366 días (92 en horas pico) y de 10.000 filas exportadas |
| Datos de otras suites en los totales | las pruebas usan octubre de 2026 y datos propios |
| Fugas de datos personales en el listado de usuarios | columnas elegidas una a una; prueba que revisa que no salgan |

## Seguimiento de complejidad (Complexity Tracking)

Sin violaciones ni dependencias nuevas.
