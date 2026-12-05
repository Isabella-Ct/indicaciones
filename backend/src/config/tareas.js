// Programación de las tareas del servidor (sin node-cron, constitución §VII): setTimeout encadenado para el
// proceso diario de las 00:05 de Bogotá y setInterval cada minuto. La lógica vive en services/tareas.service.js.
// No se programan con NODE_ENV=test: las pruebas llaman directamente a membresias.vencer(hoy) y reservas.controlar(ahora).
const env = require('./env');
const tareas = require('../services/tareas.service');

const CADA_MINUTO = 60 * 1000;
let temporizador = null;
let intervaloReservas = null;

function programarSiguiente() {
  temporizador = setTimeout(async () => {
    await tareas.vencerMembresias();
    await tareas.asegurarFestivos();
    programarSiguiente();
  }, tareas.msHastaLaMedianoche());
  temporizador.unref();
}

/** Arranca los procesos programados (lo llama index.js). */
function iniciar() {
  if (env.NODE_ENV === 'test') return;
  tareas.vencerMembresias();
  tareas.asegurarFestivos();
  programarSiguiente();
  tareas.controlarReservas();
  intervaloReservas = setInterval(tareas.controlarReservas, CADA_MINUTO);
  intervaloReservas.unref();
}

function detener() {
  if (temporizador) clearTimeout(temporizador);
  if (intervaloReservas) clearInterval(intervaloReservas);
  temporizador = null;
  intervaloReservas = null;
}

module.exports = { iniciar, detener };
