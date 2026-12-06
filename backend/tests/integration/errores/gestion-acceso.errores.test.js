// Escenarios de error E01–E10 · spec 003 Gestión de acceso (HU-12…HU-16). Los endpoints de autenticación son públicos.
const { registrar } = require('../../setup/errores');

const registro = {
  tipoDocumento: 'CC',
  numeroDocumento: '1000000004',
  nombreCompleto: 'Cliente Repetido',
  correo: 'repetido@correo.co',
  celular: '3001234567',
  contrasena: 'Clave2026',
  confirmacion: 'Clave2026',
  aceptaTratamientoDatos: true,
};

const casos = {
  E01: { metodo: 'post', ruta: '/auth/login', cuerpo: {}, quien: 'sin-token', esperado: [422], detalles: true },
  E02: { metodo: 'post', ruta: '/auth/login', cuerpo: { tipoDocumento: 'ZZ', numeroDocumento: 'abc', contrasena: 12 }, quien: 'sin-token', esperado: [422], detalles: true },
  E03: { na: 'Ningún endpoint de autenticación recibe parámetros de ruta: todos son POST/PUT sobre rutas fijas (/auth/login, /registro, /recuperar…).' },
  E04: {
    metodo: 'put',
    ruta: '/auth/contrasena',
    cuerpo: { contrasenaActual: 'x', contrasenaNueva: 'Clave2026', confirmacion: 'Clave2026' },
    quien: 'sin-token',
    esperado: [401],
  },
  E05: [
    { metodo: 'put', ruta: '/auth/contrasena', cuerpo: {}, quien: 'token-invalido', esperado: [401], nota: 'token inválido' },
    { metodo: 'put', ruta: '/auth/contrasena', cuerpo: {}, quien: 'token-revocado:operador', esperado: [401], nota: 'revocado tras logout' },
  ],
  E06: {
    na: 'Los endpoints de acceso no exigen un permiso de rol (basta la sesión); el 403 por contraseña temporal pendiente (CAMBIO_CONTRASENA_REQUERIDO) se prueba en acceso.test.js, HU-12 E4.',
  },
  E07: { na: 'Cada operación de acceso actúa solo sobre la sesión y la cuenta del propio usuario (el id sale del token): no existe un recurso ajeno al que apuntar.' },
  E08: {
    metodo: 'post',
    ruta: '/auth/login',
    cuerpo: { tipoDocumento: 'CC', numeroDocumento: '9999999999', contrasena: 'Clave2026' },
    quien: 'sin-token',
    esperado: [401],
    code: 'CREDENCIALES_INVALIDAS',
    nota: 'documento inexistente: 401 genérico por diseño (RF-ACC-02), nunca 404',
  },
  E09: { metodo: 'post', ruta: '/auth/registro', cuerpo: registro, quien: 'sin-token', esperado: [409], code: 'CUENTA_EXISTENTE' },
  E10: {
    metodo: 'post',
    ruta: '/auth/login',
    cuerpo: { tipoDocumento: 'CC', numeroDocumento: '1000000009', contrasena: 'Cliente2026*' },
    quien: 'sin-token',
    esperado: [401, 403],
    nota: 'RN-06: usuario inactivo no inicia sesión',
  },
};

registrar('003 gestion-acceso', casos);
module.exports = { modulo: '003-gestion-acceso', casos };
