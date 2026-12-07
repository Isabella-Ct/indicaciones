// Documentación Swagger UI de Tarifas (config/swagger.js): la página carga y sirve el contrato de la spec 008.
const { app, request } = require('../setup/helpers');

describe('Swagger UI · /api-docs/tarifas', () => {
  test('la página de Swagger UI responde 200 y apunta al contrato', async () => {
    const pagina = await request(app).get('/api-docs/tarifas/');
    expect(pagina.status).toBe(200);
    expect(pagina.text).toContain('PARKO · API Tarifas (Swagger)');
    const inicio = await request(app).get('/api-docs/tarifas/swagger-ui-init.js');
    expect(inicio.text).toContain('/api-docs/tarifas/openapi.yaml');
  });

  test('sirve el openapi.yaml de specs/008-tarifas sin cambios', async () => {
    const res = await request(app).get('/api-docs/tarifas/openapi.yaml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/yaml/);
    expect(res.text).toMatch(/^openapi: 3\.1\.0/);
    expect(res.text).toContain('/tarifas/{id}/estado:');
  });

  test('solo permite scripts del mismo origen', async () => {
    const res = await request(app).get('/api-docs/tarifas/');
    expect(res.headers['content-security-policy']).toContain("script-src 'self'");
    expect(res.headers['content-security-policy']).not.toContain(
      "script-src 'self' 'unsafe-inline'"
    );
  });
});
