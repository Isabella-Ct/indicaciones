// Esquemas de la bandeja de notificaciones (data-model.md: Notificacion.leida).
const { z } = require('zod');
const { camposPaginacion } = require('../../utils/paginacion');

const listar = z
  .object({ ...camposPaginacion, leida: z.enum(['true', 'false'], { errorMap: () => ({ message: 'leida debe ser true o false.' }) }).optional() })
  .strict();

const params = z.object({
  id: z.coerce.number({ invalid_type_error: 'El id debe ser un número.' }).int('El id debe ser un número entero.').positive('El id debe ser mayor que cero.'),
});

module.exports = { listar, params };
