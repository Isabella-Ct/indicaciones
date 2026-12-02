// Reglas puras de reportes (spec 015, research R-01, R-05..R-07): rangos de fechas de Bogotá, periodos del tablero,
// tabla de calor de horas pico y resumen de ingresos. Sin BD ni HTTP.
const { sumarDias, diasEntre, enBogota } = require('../../utils/fechas');

const MS_HORA = 3600000;

/** 'AAAA-MM-DD' (Bogotá) → instante de las 00:00. */
const inicioDelDia = (dia) => new Date(`${dia}T00:00:00-05:00`);

/** `desde` y `hasta` incluidos → [desde 00:00, hasta + 1 día 00:00). */
const rango = ({ desde, hasta }) => ({ desde: inicioDelDia(desde), hasta: inicioDelDia(sumarDias(hasta, 1)) });

/** Días del rango, contando ambos extremos. */
const diasDelRango = ({ desde, hasta }) => diasEntre(desde, hasta) + 1;

/** Último día del mes de 'AAAA-MM-DD'. */
function finDeMes(dia) {
  const [a, m] = dia.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
}

/**
 * RF-REP-14: periodo del tablero en días de Bogotá: hoy, semana (lunes a domingo), mes (el actual completo) o
 * mes_anterior.
 * @returns {{ clave: string, desde: string, hasta: string }}
 */
function periodo(clave, ahora) {
  const { fecha, diaSemana } = enBogota(ahora);
  if (clave === 'semana') {
    const lunes = sumarDias(fecha, 1 - diaSemana);
    return { clave, desde: lunes, hasta: sumarDias(lunes, 6) };
  }
  if (clave === 'mes') {
    const primero = `${fecha.slice(0, 8)}01`;
    return { clave, desde: primero, hasta: finDeMes(primero) };
  }
  if (clave === 'mes_anterior') {
    const ultimo = sumarDias(`${fecha.slice(0, 8)}01`, -1);
    return { clave, desde: `${ultimo.slice(0, 8)}01`, hasta: ultimo };
  }
  return { clave: 'hoy', desde: fecha, hasta: fecha };
}

/**
 * RF-REP-09: para cada día del rango y cada hora, los vehículos dentro a la media hora; promedio por día de la semana
 * (1 = lunes … 7 = domingo) y hora, y porcentaje sobre `totalCeldas`. Las horas posteriores a `ahora` no cuentan.
 * @param {Array<{ entrada: Date, salida: Date|null }>} movimientos
 * @returns {Array<{ diaSemana: number, hora: number, promedio: number, porcentaje: number }>} 168 celdas
 */
function tablaDeCalor(movimientos, { desde, hasta, ahora, totalCeldas }) {
  const suma = Array.from({ length: 7 }, () => Array(24).fill(0));
  const veces = Array.from({ length: 7 }, () => Array(24).fill(0));
  const fin = Math.min(new Date(ahora).getTime(), inicioDelDia(sumarDias(hasta, 1)).getTime());
  for (let dia = desde; dia <= hasta; dia = sumarDias(dia, 1)) {
    const diaSemana = enBogota(inicioDelDia(dia)).diaSemana;
    for (let hora = 0; hora < 24; hora += 1) {
      const instante = inicioDelDia(dia).getTime() + hora * MS_HORA + MS_HORA / 2;
      if (instante > fin) continue;
      const dentro = movimientos.filter((m) => {
        const entrada = new Date(m.entrada).getTime();
        const salida = m.salida ? new Date(m.salida).getTime() : Infinity;
        return entrada <= instante && instante < salida;
      }).length;
      suma[diaSemana - 1][hora] += dentro;
      veces[diaSemana - 1][hora] += 1;
    }
  }
  const celdas = [];
  for (let d = 0; d < 7; d += 1) {
    for (let h = 0; h < 24; h += 1) {
      const promedio = veces[d][h] ? Math.round((suma[d][h] / veces[d][h]) * 10) / 10 : 0;
      celdas.push({ diaSemana: d + 1, hora: h, promedio, porcentaje: totalCeldas ? Math.round((promedio / totalCeldas) * 100) : 0 });
    }
  }
  return celdas;
}

/** Suma por una clave: { clave: { numero, total } }. */
function agrupar(facturas, clave) {
  const grupos = {};
  for (const f of facturas) {
    const g = (grupos[f[clave] ?? 'sin_dato'] ??= { numero: 0, total: 0 });
    g.numero += 1;
    g.total += f.total;
  }
  return grupos;
}

/**
 * RF-REP-10: total, número de facturas, ticket promedio y distribución por método, tipo de vehículo y concepto.
 * @param {Array<{ total: number, metodo: string, tipoVehiculo: string, concepto: string }>} emitidas
 */
function resumirIngresos(emitidas) {
  const total = emitidas.reduce((s, f) => s + f.total, 0);
  return {
    total,
    numero: emitidas.length,
    promedio: emitidas.length ? Math.round(total / emitidas.length) : 0,
    porMetodo: agrupar(emitidas, 'metodo'),
    porTipoVehiculo: agrupar(emitidas, 'tipoVehiculo'),
    porConcepto: agrupar(emitidas, 'concepto'),
  };
}

/** Porcentaje entero (0 si no hay base). */
const porcentaje = (parte, base) => (base ? Math.round((parte / base) * 100) : 0);

module.exports = { rango, diasDelRango, periodo, tablaDeCalor, resumirIngresos, porcentaje, inicioDelDia, finDeMes };
