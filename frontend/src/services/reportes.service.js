// Una función por endpoint de reportes e indicadores (spec 015; SRS B.1 §4.15).
import { solicitar, solicitarArchivo } from './api.js';

/** Quita los filtros vacíos. */
const limpios = (filtros) =>
  Object.fromEntries(
    Object.entries(filtros).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );

/** GET /reportes/:nombre?… → { data: { titulo, columnas, filas, resumen, … }, meta? } */
export const generarReporte = (nombre, filtros = {}) =>
  solicitar(`/reportes/${nombre}`, { query: limpios(filtros) });

/** GET /reportes/:nombre?…&formato=csv|pdf → Blob (o null si no se pudo descargar). */
export function descargarReporte(nombre, filtros, formato) {
  const query = new URLSearchParams({ ...limpios(filtros), formato }).toString();
  return solicitarArchivo(`/reportes/${nombre}?${query}`);
}

/** GET /indicadores?periodo=hoy|semana|mes|mes_anterior */
export const obtenerIndicadores = async (periodo = 'hoy') =>
  (await solicitar('/indicadores', { query: { periodo } })).data;
