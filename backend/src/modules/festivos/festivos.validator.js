// Esquemas de festivos (data-model.md: Festivo.fecha, Festivo.nombre, Festivo.estado).
const { z } = require('zod');
const { camposPaginacion } = require('../../utils/paginacion');

const NO_PERMITIDOS = 'Hay campos que no se pueden enviar.';

const anio = z.coerce
  .number({ required_error: 'Indique el año.', invalid_type_error: 'El año debe ser un número.' })
  .int('El año debe ser un número entero.')
  .min(2000, 'El año va de 2000 a 2100.')
  .max(2100, 'El año va de 2000 a 2100.');

const fecha = z
  .string({ required_error: 'Indique la fecha.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD.')
  .refine((v) => {
    const [a, m, d] = v.split('-').map(Number);
    return new Date(Date.UTC(a, m - 1, d)).getUTCDate() === d;
  }, 'La fecha no existe.');

const listar = z.object({ ...camposPaginacion, anio: anio.optional() }).strict();

const sincronizacion = z.object({ anio }).strict(NO_PERMITIDOS);

const festivo = z
  .object({
    fecha,
    nombre: z.string({ required_error: 'Escriba el nombre del día.' }).trim().min(3, 'El nombre debe tener entre 3 y 80 caracteres.').max(80, 'El nombre debe tener entre 3 y 80 caracteres.'),
  })
  .strict(NO_PERMITIDOS);

const cambioEstado = z.object({ estado: z.enum(['activo', 'inactivo'], { errorMap: () => ({ message: 'El estado debe ser «activo» o «inactivo».' }) }) }).strict(NO_PERMITIDOS);

const params = z.object({
  id: z.coerce.number({ invalid_type_error: 'El id debe ser un número.' }).int('El id debe ser un número entero.').positive('El id debe ser mayor que cero.'),
});

module.exports = { listar, sincronizacion, festivo, cambioEstado, params };
