// Una función por endpoint de lecturas de placa del personal (spec 014; SRS B.1 §4.14). El servicio de
// reconocimiento envía las lecturas con su propia clave; el navegador solo las consulta y las descarta.
import { solicitar } from './api.js';

/** GET /lecturas-placa?puerta&estado=pendiente → la más reciente de la puerta (o null) */
export async function lecturaPendiente(idPuerta) {
  const { data } = await solicitar('/lecturas-placa', {
    query: { puerta: idPuerta, estado: 'pendiente', limit: 1 },
  });
  return data[0] ?? null;
}

/** PATCH /lecturas-placa/:id/descarte [Propuesta] */
export const descartarLectura = async (id) =>
  (await solicitar(`/lecturas-placa/${id}/descarte`, { method: 'PATCH' })).data;
