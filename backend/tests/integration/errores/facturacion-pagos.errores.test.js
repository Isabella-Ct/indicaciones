// Escenarios de error E01–E10 · spec 009 Facturación y pagos (HU-38…HU-45): liquidación, pagos, facturas y caja.
const { registrar } = require('../../setup/errores');
const { app, request, tokenDe, auth } = require('../../setup/helpers');
const { crearSede } = require('../../setup/sede');
const { estadia } = require('../../setup/cobro');

let sedePromesa;
const sede = () => {
  sedePromesa ??= tokenDe('admin').then((t) => crearSede(t));
  return sedePromesa;
};
afterEach(() => jest.restoreAllMocks());

/** Salida liquidada y sin pagar (reloj fijado por la ayuda de cobro). */
async function salidaSinPagar(minutos) {
  return estadia(await sede(), await tokenDe('operador'), { minutos });
}

const casos = {
  E01: { metodo: 'post', ruta: '/pagos', cuerpo: {}, quien: 'operador', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/pagos', cuerpo: { idMovimiento: 'x', metodo: 'bitcoin' }, quien: 'operador', esperado: [422], detalles: true },
  E03: { metodo: 'get', ruta: '/facturas/abc', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/facturas', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/facturas', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/facturas', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'patch', ruta: '/facturas/1/anulacion', cuerpo: { motivo: 'Motivo suficientemente largo' }, quien: 'operador', esperado: [403] },
  E07: { metodo: 'get', ruta: '/facturas/1', quien: 'cliente', esperado: [403, 404], nota: 'RNF-PRI-02: factura de otra persona' },
  E08: [
    { metodo: 'get', ruta: '/facturas/999999', quien: 'admin', esperado: [404] },
    { metodo: 'post', ruta: '/pagos', cuerpo: { idMovimiento: 999999, metodo: 'efectivo', valorRecibido: 10000 }, quien: 'operador', esperado: [404] },
  ],
  E09: {
    metodo: 'post',
    ruta: '/pagos',
    quien: 'operador',
    esperado: [409],
    nota: 'RN-22: el movimiento ya está pagado',
    cuerpo: async () => {
      const salida = await salidaSinPagar(61);
      const cuerpo = { idMovimiento: salida.idMovimiento, metodo: 'efectivo', valorRecibido: 100000 };
      const primero = await request(app).post('/api/v1/pagos').set(auth(await tokenDe('operador'))).send(cuerpo);
      if (primero.status !== 201) throw new Error(`Preparación: ${JSON.stringify(primero.body)}`);
      return cuerpo;
    },
  },
  E10: {
    metodo: 'post',
    ruta: '/pagos',
    quien: 'operador',
    esperado: [422],
    detalles: true,
    nota: 'pago en efectivo con valor recibido insuficiente',
    cuerpo: async () => ({ idMovimiento: (await salidaSinPagar(135)).idMovimiento, metodo: 'efectivo', valorRecibido: 1 }),
  },
};

registrar('009 facturacion-pagos', casos);
module.exports = { modulo: '009-facturacion-pagos', casos };
