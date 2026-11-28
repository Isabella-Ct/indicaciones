// Pruebas unitarias de las reglas de reportes (spec 015: RF-REP-09, RF-REP-10, RF-REP-14).
const { rango, diasDelRango, periodo, tablaDeCalor, resumirIngresos, porcentaje, finDeMes } = require('../../src/modules/reportes/reportes.reglas');

const bogota = (texto) => new Date(`${texto}-05:00`);

test('el rango incluye ambos días en hora de Bogotá', () => {
  expect(rango({ desde: '2026-10-01', hasta: '2026-10-31' })).toEqual({ desde: bogota('2026-10-01T00:00:00'), hasta: bogota('2026-11-01T00:00:00') });
  expect(diasDelRango({ desde: '2026-10-01', hasta: '2026-10-31' })).toBe(31);
  expect(finDeMes('2028-02-10')).toBe('2028-02-29');
});

test('RF-REP-14: periodos del tablero', () => {
  const sabado = bogota('2026-11-28T10:00:00');
  expect(periodo('hoy', sabado)).toEqual({ clave: 'hoy', desde: '2026-11-28', hasta: '2026-11-28' });
  expect(periodo('semana', sabado)).toEqual({ clave: 'semana', desde: '2026-11-23', hasta: '2026-11-29' });
  expect(periodo('mes', sabado)).toEqual({ clave: 'mes', desde: '2026-11-01', hasta: '2026-11-30' });
  expect(periodo('mes_anterior', sabado)).toEqual({ clave: 'mes_anterior', desde: '2026-10-01', hasta: '2026-10-31' });
  expect(periodo('mes_anterior', bogota('2027-01-05T08:00:00'))).toEqual({ clave: 'mes_anterior', desde: '2026-12-01', hasta: '2026-12-31' });
  expect(periodo('otro', sabado).clave).toBe('hoy');
});

test('RF-REP-09: tabla de calor 7 × 24 con el promedio a la media hora', () => {
  // Lunes 5 y lunes 12 de octubre de 2026: un carro de 08:00 a 10:00 el primero y dos el segundo de 08:00 a 09:00.
  const movimientos = [
    { entrada: bogota('2026-10-05T08:00:00'), salida: bogota('2026-10-05T10:00:00') },
    { entrada: bogota('2026-10-12T08:00:00'), salida: bogota('2026-10-12T09:00:00') },
    { entrada: bogota('2026-10-12T08:10:00'), salida: bogota('2026-10-12T09:00:00') },
  ];
  const calor = tablaDeCalor(movimientos, { desde: '2026-10-05', hasta: '2026-10-18', ahora: bogota('2026-11-01T00:00:00'), totalCeldas: 4 });
  expect(calor).toHaveLength(168);
  const lunes8 = calor.find((c) => c.diaSemana === 1 && c.hora === 8);
  expect(lunes8).toEqual({ diaSemana: 1, hora: 8, promedio: 1.5, porcentaje: 38 });
  expect(calor.find((c) => c.diaSemana === 1 && c.hora === 9)).toMatchObject({ promedio: 0.5 });
  expect(calor.find((c) => c.diaSemana === 2 && c.hora === 8)).toMatchObject({ promedio: 0, porcentaje: 0 });
});

test('un vehículo que sigue dentro cuenta hasta ahora', () => {
  const calor = tablaDeCalor([{ entrada: bogota('2026-10-05T07:00:00'), salida: null }], {
    desde: '2026-10-05',
    hasta: '2026-10-05',
    ahora: bogota('2026-10-05T09:00:00'),
    totalCeldas: 1,
  });
  expect(calor.find((c) => c.diaSemana === 1 && c.hora === 8)).toMatchObject({ promedio: 1, porcentaje: 100 });
  expect(calor.find((c) => c.diaSemana === 1 && c.hora === 9).promedio).toBe(0);
});

test('RF-REP-10: resumen de ingresos con sus distribuciones', () => {
  const r = resumirIngresos([
    { total: 9000, metodo: 'efectivo', tipoVehiculo: 'carro', concepto: 'servicio' },
    { total: 180000, metodo: 'tarjeta', tipoVehiculo: 'carro', concepto: 'membresia' },
    { total: 4000, metodo: 'efectivo', tipoVehiculo: 'moto', concepto: 'servicio' },
  ]);
  expect(r).toEqual({
    total: 193000,
    numero: 3,
    promedio: 64333,
    porMetodo: { efectivo: { numero: 2, total: 13000 }, tarjeta: { numero: 1, total: 180000 } },
    porTipoVehiculo: { carro: { numero: 2, total: 189000 }, moto: { numero: 1, total: 4000 } },
    porConcepto: { servicio: { numero: 2, total: 13000 }, membresia: { numero: 1, total: 180000 } },
  });
  expect(resumirIngresos([])).toMatchObject({ total: 0, numero: 0, promedio: 0 });
  expect(porcentaje(3, 0)).toBe(0);
  expect(porcentaje(9, 10)).toBe(90);
});
