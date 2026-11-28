// Páginas de la spec 014 (Alertas del Administrador y Notificaciones de cada usuario), con el mismo marco que las
// anteriores (se ejecuta junto con armar-paginas.js). Las campanas del encabezado están en armar-paginas.js y la
// lectura precargada en paginas-007.js.
module.exports = ({ pagina, tablaVacia }) => {
  const leidas = `<option value="">Todas</option>
                  <option value="false">Sin leer</option>
                  <option value="true">Leídas</option>`;

  // ------------------------------------------------------------------ alertas.html (HU-60)
  pagina({
    archivo: 'alertas.html',
    titulo: 'Alertas',
    vista: 'alertas.view.js',
    activo: 'alertas',
    contenido: `        <div class="molecule-page-head">
          <div>
            <h1>Alertas</h1>
            <p>// Pico y placa, incidencias, ocupación, permanencias, tarifas y lecturas dudosas · <span id="alertas-no-leidas">0</span> sin leer</p>
          </div>
        </div>

        <section class="molecule-panel" aria-labelledby="panel-alertas-titulo">
          <div class="molecule-panel-head"><h2 id="panel-alertas-titulo">Bandeja de alertas</h2></div>
          <div class="molecule-panel-body">
            <div class="molecule-filters">
              <div class="molecule-field">
                <label for="filtro-leida">Estado</label>
                <select class="atom-select" id="filtro-leida">
                  ${leidas}
                </select>
              </div>
              <div class="molecule-field">
                <label for="filtro-tipo">Tipo</label>
                <select class="atom-select" id="filtro-tipo">
                  <option value="">Todos</option>
                  <option value="pico_y_placa">Pico y placa</option>
                  <option value="incidencia">Incidencia</option>
                  <option value="ocupacion_alta">Ocupación alta</option>
                  <option value="permanencia_larga">Permanencia de 24 h</option>
                  <option value="sin_tarifa">Sin tarifa</option>
                  <option value="lectura_dudosa">Lectura dudosa</option>
                </select>
              </div>
            </div>
${tablaVacia(
  'tabla-alertas',
  'Bandeja de alertas',
  [{ texto: 'Fecha' }, { texto: 'Tipo' }, { texto: 'Mensaje' }, { texto: 'Estado' }, { texto: 'Acciones', derecha: true }],
  'w900',
  ['Sin alertas', 'No hay alertas con esos filtros.']
)}
          </div>
        </section>

        <template id="tpl-alerta">
          <tr>
            <td class="organism-data-table-cell-nowrap js-fecha"></td>
            <td class="js-tipo"></td>
            <td class="js-mensaje"></td>
            <td><span class="atom-status-chip js-estado"></span></td>
            <td class="organism-log-table-right">
              <div class="organism-data-table-row-actions">
                <button class="atom-button atom-button--ghost atom-button--sm hidden js-abrir" type="button"><span>Abrir</span></button>
                <button class="atom-button atom-button--ghost atom-button--sm hidden js-leida" type="button"><span>Marcar leída</span></button>
              </div>
            </td>
          </tr>
        </template>`,
  });

  // ------------------------------------------------------------------ notificaciones.html (HU-62)
  pagina({
    archivo: 'notificaciones.html',
    titulo: 'Notificaciones',
    vista: 'notificaciones.view.js',
    activo: 'notificaciones',
    contenido: `        <div class="molecule-page-head">
          <div>
            <h1>Notificaciones</h1>
            <p>// Reservas, membresía, facturas y avisos · <span id="notificaciones-no-leidas">0</span> sin leer</p>
          </div>
        </div>

        <section class="molecule-panel" aria-labelledby="panel-notificaciones-titulo">
          <div class="molecule-panel-head"><h2 id="panel-notificaciones-titulo">Mis notificaciones</h2></div>
          <div class="molecule-panel-body">
            <div class="molecule-filters">
              <div class="molecule-field">
                <label for="filtro-leida">Estado</label>
                <select class="atom-select" id="filtro-leida">
                  ${leidas}
                </select>
              </div>
            </div>
${tablaVacia(
  'tabla-notificaciones',
  'Mis notificaciones',
  [{ texto: 'Fecha' }, { texto: 'Aviso' }, { texto: 'Estado' }, { texto: 'Acciones', derecha: true }],
  'w760',
  ['Sin notificaciones', 'No tiene notificaciones con ese filtro.']
)}
          </div>
        </section>

        <template id="tpl-notificacion">
          <tr>
            <td class="organism-data-table-cell-nowrap js-fecha"></td>
            <td><strong class="js-titulo"></strong><span class="organism-data-table-cell-sub js-mensaje"></span></td>
            <td><span class="atom-status-chip js-estado"></span></td>
            <td class="organism-log-table-right">
              <button class="atom-button atom-button--ghost atom-button--sm hidden js-leida" type="button"><span>Marcar leída</span></button>
            </td>
          </tr>
        </template>`,
  });
};
