// Canal de avisos globales (403, sin conexión): el servicio api.js los emite y la plantilla app-layout registra quién
// los muestra (el toast). Así ni la plantilla depende de la capa de servicios ni el servicio toca la interfaz.
let oyente = () => {};

/** La plantilla registra la función que muestra el aviso. */
export function alAvisar(fn) {
  oyente = fn;
}

/** El servicio emite un aviso global. */
export function avisar(mensaje, tipo = 'error') {
  oyente(mensaje, tipo);
}
