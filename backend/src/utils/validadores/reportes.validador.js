// Esquemas de reportes e indicadores (spec 015, research R-02, R-03). Fechas 'AAAA-MM-DD' de Bogotá.
const { z } = require('zod');
const { camposPaginacion } = require('../paginacion');
const { diasDelRango } = require('../../services/reglas/reportes.reglas');

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const MAXIMO_DIAS = 366;
const MAXIMO_DIAS_HORAS_PICO = 92;

const formato = z.enum(['json', 'csv', 'pdf'], { errorMap: () => ({ message: 'El formato debe ser json, csv o pdf.' }) }).default('json');

const dia = (etiqueta) =>
  z
    .string({ required_error: `Indique la fecha ${etiqueta}.` })
    .regex(DIA, `La fecha ${etiqueta} debe tener el formato AAAA-MM-DD.`)
    .refine((v) => {
      const [a, m, d] = v.split('-').map(Number);
      return new Date(Date.UTC(a, m - 1, d)).getUTCDate() === d;
    }, `La fecha ${etiqueta} no existe.`);

/** Sin rango (usuarios, vehículos). */
const simple = z.object({ ...camposPaginacion, formato }).strict();

/** Con rango obligatorio y un máximo de días. */
const conRango = (maximo) =>
  z
    .object({ ...camposPaginacion, formato, desde: dia('desde'), hasta: dia('hasta') })
    .strict()
    .superRefine((d, ctx) => {
      if (!d.desde || !d.hasta) return;
      if (d.hasta < d.desde) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['hasta'], message: 'La fecha hasta debe ser igual o posterior a desde.' });
      else if (diasDelRango(d) > maximo) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['hasta'], message: `El rango admite máximo ${maximo} días.` });
    });

const rango = conRango(MAXIMO_DIAS);
const rangoHorasPico = conRango(MAXIMO_DIAS_HORAS_PICO);

/** Un día (hoy por defecto). */
const unDia = z.object({ formato, fecha: dia('').optional() }).strict();

const indicadores = z
  .object({ periodo: z.enum(['hoy', 'semana', 'mes', 'mes_anterior'], { errorMap: () => ({ message: 'El periodo debe ser hoy, semana, mes o mes_anterior.' }) }).default('hoy') })
  .strict();

module.exports = { simple, rango, rangoHorasPico, unDia, indicadores };
