// Pruebas de las reglas puras de festivos (spec 016, research R-01, R-04).
const { nacionales, accionAlSincronizar } = require('../../src/modules/festivos/festivos.reglas');

const item = (cambios = {}) => ({ date: '2027-01-01', localName: 'Año Nuevo', name: "New Year's Day", countryCode: 'CO', global: true, counties: null, types: ['Public'], ...cambios });

describe('nacionales', () => {
  test('toma fecha y nombre local de los festivos nacionales públicos', () => {
    expect(nacionales([item(), item({ date: '2027-01-11', localName: ' Día de los Reyes Magos ' })], 2027)).toEqual([
      { fecha: '2027-01-01', nombre: 'Año Nuevo' },
      { fecha: '2027-01-11', nombre: 'Día de los Reyes Magos' },
    ]);
  });

  test('descarta los regionales y los que no son de tipo Public', () => {
    const r = nacionales([item(), item({ date: '2027-02-02', global: false }), item({ date: '2027-03-03', types: ['Observance'] })], 2027);
    expect(r).toEqual([{ fecha: '2027-01-01', nombre: 'Año Nuevo' }]);
  });

  test('recorta el nombre a 80 caracteres', () => {
    expect(nacionales([item({ localName: 'x'.repeat(100) })], 2027)[0].nombre).toHaveLength(80);
  });

  test.each([
    ['no es una lista', { festivos: [] }],
    ['un elemento no es objeto', [null]],
    ['fecha con otro formato', [item({ date: '01/01/2027' })]],
    ['sin nombre', [item({ localName: '' })]],
    ['nombre que no es texto', [item({ localName: 5 })]],
    ['fecha de otro año', [item({ date: '2026-12-25' })]],
  ])('respuesta inválida (%s) → null', (_caso, respuesta) => {
    expect(nacionales(respuesta, 2027)).toBeNull();
  });

  test('una lista vacía es válida', () => {
    expect(nacionales([], 2027)).toEqual([]);
  });
});

describe('accionAlSincronizar', () => {
  test('agrega la fecha que no está', () => {
    expect(accionAlSincronizar(null, { nombre: 'Año Nuevo' })).toBe('agregar');
  });
  test('actualiza el nombre de un festivo de Nager.Date que cambió', () => {
    expect(accionAlSincronizar({ fuente: 'nager', nombre: 'Año nuevo' }, { nombre: 'Año Nuevo' })).toBe('actualizar');
  });
  test('no toca un festivo igual ni uno manual', () => {
    expect(accionAlSincronizar({ fuente: 'nager', nombre: 'Año Nuevo' }, { nombre: 'Año Nuevo' })).toBe('sin_cambios');
    expect(accionAlSincronizar({ fuente: 'manual', nombre: 'Día cívico' }, { nombre: 'Año Nuevo' })).toBe('sin_cambios');
  });
});
