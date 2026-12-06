// Escenarios de error E01–E10 · spec 001 Roles y permisos (HU-01…HU-06).
const { registrar } = require('../../setup/errores');

const casos = {
  E01: { metodo: 'post', ruta: '/roles', cuerpo: {}, quien: 'admin', esperado: [422], code: 'VALIDACION', detalles: true, campo: 'nombre' },
  E02: { metodo: 'post', ruta: '/roles', cuerpo: { nombre: 12345, descripcion: 'x', permisos: 'no-es-lista' }, quien: 'admin', esperado: [422], detalles: true },
  E03: { metodo: 'get', ruta: '/roles/abc', quien: 'admin', esperado: [422], detalles: true },
  E04: { metodo: 'get', ruta: '/roles', quien: 'sin-token', esperado: [401] },
  E05: [
    { metodo: 'get', ruta: '/roles', quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'get', ruta: '/roles', quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: { metodo: 'post', ruta: '/roles', cuerpo: { nombre: 'Rol de prueba', descripcion: 'x', permisos: [1] }, quien: 'operador', esperado: [403] },
  E07: { na: 'Los roles y permisos son un catálogo sin dueño: ningún recurso pertenece a un Cliente (el 403 del Cliente se prueba en E06).' },
  E08: { metodo: 'get', ruta: '/roles/999999', quien: 'admin', esperado: [404], code: 'ROL_NO_ENCONTRADO' },
  E09: { metodo: 'post', ruta: '/roles', cuerpo: { nombre: 'Administrador', descripcion: 'Duplicado', permisos: [1] }, quien: 'admin', esperado: [409] },
  E10: { metodo: 'patch', ruta: '/roles/1/estado', cuerpo: { estado: 'inactivo' }, quien: 'admin', esperado: [409, 422], nota: 'RN-01: un rol base no se inactiva' },
};

registrar('001 roles-permisos', casos);
module.exports = { modulo: '001-roles-permisos', casos };
