// Validación de GET /api/v1/disponibilidad (HU-24 · RF-CLD-22, RF-CLD-23).
const { z } = require('zod');

const consulta = z
  .object({
    parqueadero: z.coerce
      .number({ invalid_type_error: 'El parqueadero debe ser un número.' })
      .int('El parqueadero debe ser un número entero.')
      .positive('El parqueadero debe ser mayor que cero.')
      .optional(),
  })
  .strict();

module.exports = { consulta };
