// ESLint (flat config). Se ejecuta desde la raíz del repo: ver script "lint" en package.json.
const js = require('@eslint/js');

const globalesNode = {
  require: 'readonly',
  module: 'writable',
  exports: 'writable',
  process: 'readonly',
  __dirname: 'readonly',
  __filename: 'readonly',
  console: 'readonly',
  Buffer: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  setImmediate: 'readonly',
  // Node 20: fetch global para la API externa Nager.Date (spec 016).
  fetch: 'readonly',
  AbortController: 'readonly',
};

const globalesJest = {
  describe: 'readonly',
  test: 'readonly',
  it: 'readonly',
  expect: 'readonly',
  beforeAll: 'readonly',
  afterAll: 'readonly',
  beforeEach: 'readonly',
  afterEach: 'readonly',
  jest: 'readonly',
};

const globalesNavegador = {
  window: 'readonly',
  document: 'readonly',
  navigator: 'readonly',
  location: 'readonly',
  history: 'readonly',
  fetch: 'readonly',
  console: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  requestAnimationFrame: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  Blob: 'readonly',
  File: 'readonly',
  FormData: 'readonly',
  Intl: 'readonly',
  HTMLElement: 'readonly',
  HTMLDialogElement: 'readonly',
  AbortController: 'readonly',
  DOMException: 'readonly',
  Node: 'readonly',
  Event: 'readonly',
  CustomEvent: 'readonly',
  KeyboardEvent: 'readonly',
  EventSource: 'readonly',
};

const reglasComunes = {
  'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
  eqeqeq: ['error', 'always'],
  'no-var': 'error',
  'prefer-const': 'error',
};

// Atomic Design (constitución §V): un componente solo importa niveles inferiores y nunca la capa
// de servicios (los componentes no llaman a la API; lo hacen las páginas en js/views).
const SIN_SERVICIOS = { group: ['**/services/*'], message: 'Los componentes no llaman a la API: hágalo desde la página (js/views).' };
const nivelesProhibidos = (niveles) => ({
  group: niveles.map((n) => `**/components/${n}/*`).concat(niveles.map((n) => `../${n}/*`)),
  message: 'Atomic Design: un componente solo puede importar componentes de niveles inferiores.',
});
const reglaAtomica = (niveles) => ({
  'no-restricted-imports': [
    'error',
    { patterns: niveles.length ? [SIN_SERVICIOS, nivelesProhibidos(niveles)] : [SIN_SERVICIOS] },
  ],
});

// Candados de la estructura por capas (constitución v1.1.0, principio II). El código es CommonJS, así que se
// vigilan las llamadas a require() con no-restricted-syntax.
// Excepción acotada: services/reglas/ contiene funciones puras (sin I/O) que los validadores de utils/ y los models
// reutilizan (normalizarPlaca, digitosATexto…); por eso esa subcarpeta se puede importar desde ellos.
const prohibirRequire = (patron, message) => ({
  selector: `CallExpression[callee.name='require'][arguments.0.value=/${patron}/]`,
  message,
});
const SEP = String.fromCharCode(92) + '/'; // «/»: la barra se escapa dentro del selector de expresión regular
const INI = '(^|' + SEP + ')';
const SERVICIOS_SIN_REGLAS = INI + 'services' + SEP + '(?!reglas' + SEP + ')';
const DB = INI + 'config' + SEP + 'database';
const MODELS = INI + 'models' + SEP;
const CAPAS_ALTAS = INI + '(controllers|routes)' + SEP;
const MIDDLEWARE = INI + 'middleware' + SEP;
const CONFIG = INI + 'config' + SEP;
const reglasCapas = (...restricciones) => ({ 'no-restricted-syntax': ['error', ...restricciones] });

module.exports = [
  {
    ignores: ['**/node_modules/**', 'backend/uploads/**', 'backend/coverage/**', 'backend/docs/**', 'docs/**'],
  },
  js.configs.recommended,
  {
    files: ['backend/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: globalesNode },
    rules: reglasComunes,
  },
  {
    files: ['backend/tests/**/*.js'],
    languageOptions: { globals: { ...globalesNode, ...globalesJest } },
  },
  // ---- Candados de capas del backend ----
  {
    files: ['backend/src/controllers/**/*.js'],
    rules: reglasCapas(
      prohibirRequire(MODELS, 'Un controller no importa models: llama al service.'),
      prohibirRequire(DB, 'Un controller no toca config/database: llama al service.')
    ),
  },
  {
    files: ['backend/src/routes/**/*.js'],
    rules: reglasCapas(
      prohibirRequire(SERVICIOS_SIN_REGLAS, 'Una ruta solo importa controllers y middleware.'),
      prohibirRequire(MODELS, 'Una ruta solo importa controllers y middleware.'),
      prohibirRequire(DB, 'Una ruta solo importa controllers y middleware.')
    ),
  },
  {
    files: ['backend/src/models/**/*.js'],
    rules: reglasCapas(
      prohibirRequire(SERVICIOS_SIN_REGLAS, 'Un model no importa services (solo services/reglas, funciones puras).'),
      prohibirRequire(CAPAS_ALTAS, 'Un model no importa controllers ni routes.')
    ),
  },
  {
    files: ['backend/src/utils/**/*.js'],
    rules: reglasCapas(
      prohibirRequire(SERVICIOS_SIN_REGLAS, 'utils no importa ninguna capa (solo services/reglas, funciones puras).'),
      prohibirRequire(MODELS, 'utils no importa ninguna capa ni contiene SQL.'),
      prohibirRequire(CAPAS_ALTAS, 'utils no importa ninguna capa.'),
      prohibirRequire(MIDDLEWARE, 'utils no importa ninguna capa.'),
      prohibirRequire(CONFIG, 'utils no importa ninguna capa.')
    ),
  },
  {
    files: ['frontend/js/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globalesNavegador },
    rules: {
      ...reglasComunes,
      // Constitución §V: datos externos solo con textContent (nunca HTML interpretado).
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Usa textContent o <template> (constitución §V).' },
        { property: 'outerHTML', message: 'Usa textContent o <template> (constitución §V).' },
        { property: 'insertAdjacentHTML', message: 'Usa textContent o <template> (constitución §V).' },
      ],
    },
  },
  { files: ['frontend/js/components/atomos/**/*.js'], rules: reglaAtomica(['moleculas', 'organismos', 'plantillas']) },
  { files: ['frontend/js/components/moleculas/**/*.js'], rules: reglaAtomica(['organismos', 'plantillas']) },
  { files: ['frontend/js/components/organismos/**/*.js'], rules: reglaAtomica(['plantillas']) },
  { files: ['frontend/js/components/plantillas/**/*.js'], rules: reglaAtomica([]) },
];
