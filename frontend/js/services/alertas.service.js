// Una función por endpoint de alertas (spec 014; SRS B.1 §4.14).
import { solicitar } from '../api/http.js';

/** GET /alertas?leida&tipo&page&limit (alertas.ver) → { data, meta: { …, noLeidas } } */
export const listarAlertas = ({ leida, tipo, page = 1, limit = 20 } = {}) => solicitar('/alertas', { query: { leida, tipo, page, limit } });

/** PATCH /alertas/:id/lectura */
export const marcarAlertaLeida = async (id) => (await solicitar(`/alertas/${id}/lectura`, { method: 'PATCH' })).data;
