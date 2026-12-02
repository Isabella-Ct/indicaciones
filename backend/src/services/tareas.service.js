// Lógica de las tareas programadas (la programación vive en config/tareas.js).
// - spec 010 (research R-05): vencimiento diario de membresías (RF-MEM-08).
// - spec 012 (research R-07): control de reservas (RF-RES-08, RF-RES-09).
// - spec 014 (research R-04, R-06): alertas de permanencia larga, reintentos del correo y avisos de membresías por vencer.
// - spec 016 (research R-06): sincronización de festivos con Nager.Date. Si la API externa falla, se reintenta al día siguiente.
const membresias = require('../modules/membresias/membresias.service');
const reservas = require('../modules/reservas/reservas.service');
const alertas = require('../modules/alertas/alertas.service');
const notificaciones = require('../modules/notificaciones/notificaciones.service');
const festivos = require('../modules/festivos/festivos.service');

const BOGOTA_UTC = -5; // Colombia no tiene horario de verano.

/** Milisegundos hasta las próximas 00:05 de Bogotá. */
function msHastaLaMedianoche(ahora = new Date()) {
  const bogota = new Date(ahora.getTime() + BOGOTA_UTC * 3600000);
  const siguiente = Date.UTC(bogota.getUTCFullYear(), bogota.getUTCMonth(), bogota.getUTCDate() + 1, 0, 5) - BOGOTA_UTC * 3600000;
  return siguiente - ahora.getTime();
}

async function vencerMembresias() {
  try {
    const cantidad = await membresias.vencer();
    if (cantidad) console.log(`Membresías vencidas: ${cantidad}`);
    const avisadas = await membresias.avisarVencimientos();
    if (avisadas) console.log(`Avisos de membresía por vencer: ${avisadas}`);
  } catch (error) {
    console.error('No se pudo ejecutar el vencimiento de membresías:', error.message);
  }
}

/** Festivos del año (HU-67): si Nager.Date no responde, quedan los guardados y se intenta de nuevo mañana. */
async function asegurarFestivos() {
  for (const anio of festivos.aniosPorAsegurar()) {
    try {
      const resultado = await festivos.asegurarAnio(anio);
      if (resultado) console.log(`Festivos ${anio}: ${resultado.agregados} agregados desde Nager.Date`);
    } catch (error) {
      console.error(`No se pudieron sincronizar los festivos de ${anio}:`, error.message);
    }
  }
}

/** Una tarea del control de cada minuto: si falla, se registra y las demás siguen. */
async function correr(nombre, tarea) {
  try {
    await tarea();
  } catch (error) {
    console.error(`No se pudo ejecutar ${nombre}:`, error.message);
  }
}

/** Cada minuto: reservas (RF-RES-08, RF-RES-09), permanencias de más de 24 h (RF-MON-04) y reintentos del correo (RF-MON-07). */
async function controlarReservas() {
  await correr('el control de reservas', async () => {
    const { vencidas, reasignadas } = await reservas.controlar();
    if (vencidas || reasignadas) console.log(`Reservas: ${vencidas} vencidas, ${reasignadas} reasignadas`);
  });
  await correr('el control de permanencias', () => alertas.controlarPermanencias());
  await correr('los reintentos de correo', () => notificaciones.reintentar());
}

module.exports = { vencerMembresias, asegurarFestivos, controlarReservas, msHastaLaMedianoche };
