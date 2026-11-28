// Páginas de la spec 015 (Reportes y el Tablero del administrador), con el mismo marco que las anteriores (se ejecuta
// junto con armar-paginas.js). Las tablas de los reportes tienen columnas dinámicas (organismos/tabla-reporte.js).
module.exports = ({ pagina, icono }) => {
  const tablaReporte = (id, vacio) => `<div class="organism-data-table hidden" id="${id}">
              <div class="organism-data-table-scroll" tabindex="0" role="region" aria-label="Resultado del reporte">
                <table class="organism-log-table organism-data-table-table">
                  <caption class="visually-hidden"></caption>
                  <thead><tr></tr></thead>
                  <tbody></tbody>
                </table>
              </div>
              <div class="molecule-empty-state hidden"><strong>Sin datos</strong><p>${vacio}</p></div>
            </div>`;
  const kpi = (id, etiqueta, { medidor = false } = {}) => `<div class="molecule-kpi" id="${id}">
                <p class="atom-label-caps">${etiqueta}</p>
                <p class="molecule-kpi-value">—</p>
                ${medidor ? '<div class="atom-meter"><span></span></div>' : ''}
                <p class="molecule-kpi-note"></p>
              </div>`;

  // ------------------------------------------------------------------ reportes.html (HU-63, HU-64, HU-65)
  pagina({
    archivo: 'reportes.html',
    titulo: 'Reportes',
    vista: 'reportes.view.js',
    activo: 'reportes',
    contenido: `        <div class="molecule-page-head">
          <div>
            <h1>Reportes</h1>
            <p>// Operativos, ocupación y uso, y financiero · sin movimientos ni facturas anulados</p>
          </div>
        </div>

        <section class="molecule-panel" aria-labelledby="panel-filtros-titulo">
          <div class="molecule-panel-head"><h2 id="panel-filtros-titulo">Generar un reporte</h2></div>
          <div class="molecule-panel-body">
            <form class="molecule-filters" id="form-reporte" novalidate>
              <div class="molecule-field">
                <label for="reporte-nombre">Reporte</label>
                <select class="atom-select" id="reporte-nombre">
                  <optgroup label="Operativos">
                    <option value="usuarios">Usuarios</option>
                    <option value="vehiculos">Vehículos</option>
                    <option value="entradas">Entradas</option>
                    <option value="salidas">Salidas</option>
                    <option value="incidencias">Incidencias</option>
                  </optgroup>
                  <optgroup label="Ocupación y uso">
                    <option value="restringidos">Vehículos restringidos (pico y placa)</option>
                    <option value="ocupacion-diaria">Celdas ocupadas por día</option>
                    <option value="celdas-top">Celdas más usadas</option>
                    <option value="vehiculos-top">Vehículos frecuentes</option>
                    <option value="horas-pico">Horas y días pico</option>
                  </optgroup>
                  <optgroup label="Financiero">
                    <option value="ingresos">Ingresos</option>
                  </optgroup>
                </select>
              </div>
              <div class="molecule-field hidden" id="reporte-desde-campo">
                <label for="reporte-desde">Desde</label>
                <input class="atom-input" id="reporte-desde" type="date" aria-describedby="reporte-desde-error" />
                <p class="molecule-field-error" id="reporte-desde-error" aria-live="polite"></p>
              </div>
              <div class="molecule-field hidden" id="reporte-hasta-campo">
                <label for="reporte-hasta">Hasta</label>
                <input class="atom-input" id="reporte-hasta" type="date" aria-describedby="reporte-hasta-error" />
                <p class="molecule-field-error" id="reporte-hasta-error" aria-live="polite"></p>
              </div>
              <div class="molecule-field hidden" id="reporte-fecha-campo">
                <label for="reporte-fecha">Fecha</label>
                <input class="atom-input" id="reporte-fecha" type="date" aria-describedby="reporte-fecha-error" />
                <p class="molecule-field-error" id="reporte-fecha-error" aria-live="polite"></p>
              </div>
              <button class="atom-button" type="submit" id="reporte-generar">${icono('i-eye')}<span>Generar</span></button>
              <button class="atom-button atom-button--ghost hidden" type="button" id="reporte-csv"><span>CSV</span></button>
              <button class="atom-button atom-button--ghost hidden" type="button" id="reporte-pdf">${icono('i-print')}<span>PDF</span></button>
              <a class="hidden" id="reporte-descarga" href="#" download>Descarga</a>
            </form>
          </div>
        </section>

        <section class="molecule-panel hidden" id="panel-resultado" aria-labelledby="resultado-titulo" aria-live="polite">
          <div class="molecule-panel-head"><h2 id="resultado-titulo">Resultado</h2></div>
          <div class="molecule-panel-body">
            <p class="molecule-field-hint" id="resultado-periodo"></p>
            <dl class="molecule-data-list" id="resultado-resumen"></dl>
            <figure class="organism-heatmap hidden" id="resultado-calor" aria-label="Ocupación promedio por día y hora">
              <div class="organism-heatmap-scroll"><div class="organism-heatmap-grid"></div></div>
              <figcaption class="molecule-field-hint">Más oscuro = más vehículos dentro en promedio (relativo al máximo del periodo).</figcaption>
            </figure>
            ${tablaReporte('resultado-tabla', 'No hay registros para el periodo.')}
            <h3 class="atom-label-caps hidden" id="resultado-extra-titulo"></h3>
            ${tablaReporte('resultado-extra', 'Sin registros.')}
            <nav class="molecule-pagination hidden" id="resultado-paginacion" aria-label="Paginación">
              <button class="atom-button atom-button--ghost atom-button--sm" type="button" id="resultado-anterior"><span>Anterior</span></button>
              <p class="molecule-pagination-status" id="resultado-pagina" aria-live="polite"></p>
              <button class="atom-button atom-button--ghost atom-button--sm" type="button" id="resultado-siguiente"><span>Siguiente</span></button>
            </nav>
          </div>
        </section>

        <template id="tpl-reporte-th"><th scope="col"></th></template>
        <template id="tpl-reporte-tr"><tr></tr></template>
        <template id="tpl-reporte-td"><td></td></template>
        <template id="tpl-resumen"><div><dt></dt><dd></dd></div></template>
        <template id="tpl-calor-etiqueta"><span></span></template>
        <template id="tpl-calor-celda"><span class="organism-heatmap-cell" role="img"></span></template>`,
  });

  // ------------------------------------------------------------------ tablero.html (HU-66)
  pagina({
    archivo: 'tablero.html',
    titulo: 'Tablero',
    vista: 'tablero.view.js',
    activo: 'tablero',
    contenido: `        <div class="molecule-page-head">
          <div>
            <h1>Tablero</h1>
            <p>// Indicadores clave de la operación · <span id="tablero-periodo">hoy</span></p>
          </div>
          <div class="molecule-page-head-actions">
            <div class="molecule-field">
              <label for="tablero-selector">Periodo</label>
              <select class="atom-select" id="tablero-selector">
                <option value="hoy">Hoy</option>
                <option value="semana">Esta semana</option>
                <option value="mes">Mes actual</option>
                <option value="mes_anterior">Mes anterior</option>
              </select>
            </div>
          </div>
        </div>

        <section class="molecule-panel" aria-labelledby="tablero-ahora-titulo">
          <div class="molecule-panel-head"><h2 id="tablero-ahora-titulo">Ahora</h2></div>
          <div class="molecule-panel-body" aria-live="polite">
            <div class="organism-kpis">
              ${kpi('kpi-carros', 'Ocupación carros', { medidor: true })}
              ${kpi('kpi-motos', 'Ocupación motos', { medidor: true })}
              ${kpi('kpi-membresias', 'Membresías activas')}
              ${kpi('kpi-incidencias', 'Incidencias abiertas')}
            </div>
          </div>
        </section>

        <section class="molecule-panel" aria-labelledby="tablero-periodo-titulo">
          <div class="molecule-panel-head"><h2 id="tablero-periodo-titulo">En el periodo</h2></div>
          <div class="molecule-panel-body" aria-live="polite">
            <div class="organism-kpis">
              ${kpi('kpi-entradas', 'Entradas')}
              ${kpi('kpi-salidas', 'Salidas')}
              ${kpi('kpi-estadia', 'Estadía promedio')}
              ${kpi('kpi-ingresos', 'Ingresos del periodo')}
              ${kpi('kpi-ingresos-hoy', 'Ingresos de hoy')}
              ${kpi('kpi-ingresos-mes', 'Ingresos del mes')}
            </div>
          </div>
        </section>`,
  });
};
