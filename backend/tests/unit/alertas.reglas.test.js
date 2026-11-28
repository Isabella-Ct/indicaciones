// Pruebas unitarias de las reglas de alertas y notificaciones (spec 014: RF-MON-04, RF-MON-05, RF-MON-07).
const { enlaceDe, ocupacionAlta, permanenciaLarga } = require('../../src/modules/alertas/alertas.reglas');
const { llevaCorreo, quedanIntentos, MAX_INTENTOS } = require('../../src/modules/notificaciones/notificaciones.reglas');

test('HU-60 E3: el enlace lleva al registro relacionado', () => {
  expect(enlaceDe('incidencia:7')).toBe('/incidencia.html?id=7');
  expect(enlaceDe('movimiento:3')).toBe('/movimientos.html');
  expect(enlaceDe('permanencia:3')).toBe('/movimientos.html');
  expect(enlaceDe('rechazo:ABC123')).toBe('/movimientos.html');
  expect(enlaceDe('lectura:9')).toBe('/movimientos.html');
  expect(enlaceDe('ocupacion:1:carro')).toBe('/celdas.html');
  expect(enlaceDe(null)).toBeNull();
});

test('ocupación alta: más del 90 % de las celdas del tipo', () => {
  expect(ocupacionAlta({ ocupadas: 9, total: 10 })).toBe(false);
  expect(ocupacionAlta({ ocupadas: 10, total: 11 })).toBe(true);
  expect(ocupacionAlta({ ocupadas: 0, total: 0 })).toBe(false);
});

test('permanencia larga: desde las 24 horas dentro', () => {
  const entrada = new Date('2026-11-26T10:00:00-05:00');
  expect(permanenciaLarga(entrada, new Date('2026-11-27T09:59:00-05:00'))).toBe(false);
  expect(permanenciaLarga(entrada, new Date('2026-11-27T10:00:00-05:00'))).toBe(true);
});

test('RF-MON-07: hasta 3 intentos de correo', () => {
  expect(MAX_INTENTOS).toBe(3);
  expect(quedanIntentos(2)).toBe(true);
  expect(quedanIntentos(3)).toBe(false);
  expect(llevaCorreo('ambos')).toBe(true);
  expect(llevaCorreo('app')).toBe(false);
});
