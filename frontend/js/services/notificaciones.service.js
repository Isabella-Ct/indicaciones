// Una función por endpoint de notificaciones (spec 014; SRS B.1 §4.14).
import { solicitar } from '../api/http.js';

/** GET /usuarios/me/notificaciones?leida&page&limit → { data, meta: { …, noLeidas } } */
export const misNotificaciones = ({ leida, page = 1, limit = 20 } = {}) => solicitar('/usuarios/me/notificaciones', { query: { leida, page, limit } });

/** PATCH /notificaciones/:id/lectura (solo las propias) */
export const marcarNotificacionLeida = async (id) => (await solicitar(`/notificaciones/${id}/lectura`, { method: 'PATCH' })).data;
