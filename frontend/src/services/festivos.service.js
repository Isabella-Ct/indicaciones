// Una función por endpoint de festivos (spec 016; consumo de la API externa Nager.Date desde el servidor).
import { solicitar } from './api.js';

/** GET /festivos?anio&page&limit (restricciones.ver) → { data, meta } */
export const listarFestivos = ({ anio, page = 1, limit = 50 } = {}) =>
  solicitar('/festivos', { query: { anio, page, limit } });

/** POST /festivos (día manual sin pico y placa) */
export const crearFestivo = async (datos) =>
  (await solicitar('/festivos', { method: 'POST', body: datos })).data;

/** PATCH /festivos/:id/estado */
export const cambiarEstadoFestivo = async (id, estado) =>
  (await solicitar(`/festivos/${id}/estado`, { method: 'PATCH', body: { estado } })).data;

/** POST /festivos/sincronizacion → { anio, recibidos, agregados, actualizados, sinCambios } (502/503/504 si Nager.Date falla) */
export const sincronizarFestivos = async (anio) =>
  (await solicitar('/festivos/sincronizacion', { method: 'POST', body: { anio } })).data;
