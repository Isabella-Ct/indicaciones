// Escenarios de error E01–E10 · spec 002 Gestión de usuarios (HU-07…HU-11).
const { registrar } = require('../../setup/errores');

const valido = {
  tipoDocumento: 'CC',
  numeroDocumento: '1000000001',
  nombreCompleto: 'Duplicado de Prueba',
  correo: 'duplicado.prueba@parqueaderoabc.co',
  celular: '3001234567',
  idRol: 3,
  aceptaTratamientoDatos: true,
};

const casos = {
  E01: { metodo: 'post', ruta: '/usuarios', cuerpo: {}, quien: 'admin', esperado: [422], code: 'VALIDACION', detalles: true, campo: 'nombreCompleto' },
  E02: {
    metodo: 'post',
    ruta: '/usuarios',
    cuerpo: { ...valido, tipoDocumento: 'XX', numeroDocumento: 'abc', correo: 'no-es-correo', celular: '1' },
    quien: 'admin',
    esperado: [422],
    detalles: true,
    campo: 'correo',
  },
  E03: { metodo: 'get', ruta: '/usuarios/abc', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/usuarios', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/usuarios', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/usuarios', quien: 'token-revocado:supervisor', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/usuarios', cuerpo: valido, quien: 'cliente', esperado: [403] },
  E07: { metodo: 'get', ruta: '/usuarios/5', quien: 'cliente', esperado: [403, 404], nota: 'RNF-PRI-02: datos de otra persona' },
  E08: { metodo: 'get', ruta: '/usuarios/999999', quien: 'admin', esperado: [404], code: 'USUARIO_NO_ENCONTRADO' },
  E09: { metodo: 'post', ruta: '/usuarios', cuerpo: valido, quien: 'admin', esperado: [409], nota: 'documento ya registrado' },
  E10: {
    metodo: 'post',
    ruta: '/usuarios',
    cuerpo: { ...valido, numeroDocumento: '1999999991', correo: 'rol.inexistente@parqueaderoabc.co', idRol: 999999 },
    quien: 'admin',
    esperado: [422],
    detalles: true,
    nota: 'rol inexistente o inactivo',
  },
};

registrar('002 gestion-usuarios', casos);
module.exports = { modulo: '002-gestion-usuarios', casos };
