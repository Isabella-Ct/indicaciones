// Página de la spec 016 (Configuración › Festivos), con el mismo marco que las anteriores (se ejecuta junto con
// armar-paginas.js). El aviso «Festivo: sin pico y placa» usa el marcado de partes-pico-placa.js.
module.exports = ({ pagina, tablaVacia, icono }) => {
  const requerido = '<span class="molecule-field-required" aria-hidden="true"> *</span>';

  pagina({
    archivo: 'festivos.html',
    titulo: 'Festivos',
    vista: 'festivos.view.js',
    activo: 'festivos',
    contenido: `        <div class="molecule-page-head">
          <div>
            <h1>Festivos</h1>
            <p>// Configuración › días sin pico y placa · festivos de Colombia desde Nager.Date</p>
          </div>
          <div class="molecule-page-head-actions">
            <button class="atom-button atom-button--ghost hidden" type="button" id="accion-sincronizar">${icono('i-in')}<span>Sincronizar con Nager.Date</span></button>
            <button class="atom-button hidden" type="button" id="accion-nuevo">${icono('i-calendar')}<span>Nuevo festivo</span></button>
          </div>
        </div>

        <div class="molecule-alert molecule-alert--info hidden" id="festivos-resultado" aria-live="polite">
          ${icono('i-info')}<p></p>
        </div>

        <section class="molecule-panel" aria-labelledby="panel-festivos-titulo">
          <div class="molecule-panel-head"><h2 id="panel-festivos-titulo">Festivos del año</h2></div>
          <div class="molecule-panel-body">
            <form class="molecule-filters" id="form-anio" novalidate>
              <div class="molecule-field">
                <label for="filtro-anio">Año</label>
                <input class="atom-input" id="filtro-anio" type="number" min="2000" max="2100" step="1" inputmode="numeric" aria-describedby="filtro-anio-error" />
                <p class="molecule-field-error" id="filtro-anio-error" aria-live="polite"></p>
              </div>
              <button class="atom-button atom-button--ghost" type="submit"><span>Ver año</span></button>
            </form>
${tablaVacia(
  'tabla-festivos',
  'Festivos del año',
  [{ texto: 'Fecha' }, { texto: 'Día' }, { texto: 'Nombre' }, { texto: 'Origen' }, { texto: 'Estado' }, { texto: 'Acciones', derecha: true }],
  'w760',
  ['Sin festivos', 'Este año no tiene festivos guardados. Sincronícelo con Nager.Date o agregue un día.']
)}
            <p class="molecule-field-hint">En un festivo activo no aplica el pico y placa; al desactivarlo, ese día vuelve a aplicar.</p>
          </div>
        </section>

        <template id="tpl-festivo">
          <tr>
            <td class="mono js-fecha"></td>
            <td class="js-dia"></td>
            <td><strong class="js-nombre"></strong></td>
            <td class="js-fuente"></td>
            <td><span class="atom-status-chip js-estado"></span></td>
            <td class="organism-log-table-right">
              <div class="organism-data-table-row-actions">
                <button class="atom-button atom-button--ghost atom-button--sm hidden js-cambiar" type="button"><span></span></button>
              </div>
            </td>
          </tr>
        </template>`,
    extra: `
    <dialog class="organism-modal" id="dialogo-festivo" aria-labelledby="dialogo-festivo-titulo">
      <header class="organism-modal-head">
        <div><h2 id="dialogo-festivo-titulo">Nuevo festivo</h2><p>// Un día sin pico y placa que no trae Nager.Date</p></div>
        <button class="atom-icon-button" type="button" data-cerrar aria-label="Cerrar">${icono('i-x')}</button>
      </header>
      <div class="organism-modal-body">
        <form class="organism-form--grid" id="form-festivo" novalidate>
          <div class="molecule-alert molecule-alert--error molecule-field--full hidden" id="festivo-alerta" aria-live="assertive">
            ${icono('i-alert')}<p></p>
          </div>
          <div class="molecule-field">
            <label for="festivo-fecha">Fecha${requerido}</label>
            <input class="atom-input" id="festivo-fecha" type="date" required aria-describedby="festivo-fecha-error" />
            <p class="molecule-field-error" id="festivo-fecha-error" aria-live="polite"></p>
          </div>
          <div class="molecule-field">
            <label for="festivo-nombre">Nombre${requerido}</label>
            <input class="atom-input" id="festivo-nombre" type="text" required maxlength="80" autocomplete="off" placeholder="Día cívico" aria-describedby="festivo-nombre-hint festivo-nombre-error" />
            <p class="molecule-field-hint" id="festivo-nombre-hint">De 3 a 80 caracteres.</p>
            <p class="molecule-field-error" id="festivo-nombre-error" aria-live="polite"></p>
          </div>
        </form>
      </div>
      <footer class="organism-modal-foot">
        <button class="atom-button atom-button--ghost" type="button" data-cerrar><span>Cancelar</span></button>
        <button class="atom-button" type="submit" form="form-festivo" id="festivo-guardar">${icono('i-check')}<span>Guardar</span></button>
      </footer>
    </dialog>
`,
  });
};
