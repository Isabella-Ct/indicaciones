// Esquemas de lecturas de placa (data-model.md: LecturaPlaca.placa_leida, LecturaPlaca.confianza,
// LecturaPlaca.id_puerta, LecturaPlaca.fecha_hora, LecturaPlaca.imagen_url, LecturaPlaca.estado).
const { z } = require('zod');
const { camposPaginacion } = require('../../utils/paginacion');
const { normalizarPlaca } = require('../../services/reglas/vehiculos.reglas');

const NO_PERMITIDOS = 'Hay campos que no se pueden enviar.';
const HORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

const id = (etiqueta) =>
  z.coerce
    .number({ required_error: `Indique ${etiqueta}.`, invalid_type_error: `${etiqueta} debe ser un número.` })
    .int(`${etiqueta} debe ser un número entero.`)
    .positive(`${etiqueta} debe ser mayor que cero.`);

/** RF-MON-01: lo que envía el servicio de reconocimiento. */
const lectura = z
  .object({
    placa: z
      .string({ required_error: 'Indique la placa leída.', invalid_type_error: 'La placa debe ser texto.' })
      .transform(normalizarPlaca)
      .pipe(z.string().min(5, 'La placa leída no es válida.').max(10, 'La placa leída no es válida.')),
    confianza: z
      .number({ required_error: 'Indique la confianza de la lectura.', invalid_type_error: 'La confianza debe ser un número.' })
      .min(0, 'La confianza va de 0 a 100.')
      .max(100, 'La confianza va de 0 a 100.'),
    idPuerta: id('la puerta'),
    fechaHora: z
      .string()
      .regex(HORA, 'La fecha y hora debe tener el formato AAAA-MM-DDTHH:MM:SS.')
      .transform((v) => new Date(`${v.length === 16 ? `${v}:00` : v}-05:00`))
      .optional(),
    imagenUrl: z.string().url('La imagen debe ser una URL.').max(255, 'La URL de la imagen admite máximo 255 caracteres.').optional(),
  })
  .strict(NO_PERMITIDOS);

const listar = z
  .object({
    ...camposPaginacion,
    puerta: id('la puerta').optional(),
    estado: z.enum(['pendiente', 'confirmada', 'descartada'], { errorMap: () => ({ message: 'El estado debe ser pendiente, confirmada o descartada.' }) }).optional(),
  })
  .strict();

const params = z.object({ id: id('El id') });

module.exports = { lectura, listar, params };
