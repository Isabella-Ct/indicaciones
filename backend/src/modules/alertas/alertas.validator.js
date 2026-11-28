// Esquemas de la bandeja de alertas (data-model.md: Alerta.tipo, Alerta.leida).
const { z } = require('zod');
const { camposPaginacion } = require('../../utils/paginacion');

const TIPOS = ['pico_y_placa', 'ocupacion_alta', 'incidencia', 'permanencia_larga', 'sin_tarifa', 'lectura_dudosa'];

const listar = z
  .object({
    ...camposPaginacion,
    leida: z.enum(['true', 'false'], { errorMap: () => ({ message: 'leida debe ser true o false.' }) }).optional(),
    tipo: z.enum(TIPOS, { errorMap: () => ({ message: `El tipo debe ser ${TIPOS.join(', ')}.` }) }).optional(),
  })
  .strict();

const params = z.object({
  id: z.coerce.number({ invalid_type_error: 'El id debe ser un número.' }).int('El id debe ser un número entero.').positive('El id debe ser mayor que cero.'),
});

module.exports = { listar, params };
