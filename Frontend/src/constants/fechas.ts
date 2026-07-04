/** Convierte una fecha en formato ISO (yyyy-mm-dd), como se guarda y se pasa a los inputs de tipo date, al formato de visualización dd/mm/yyyy. */
export const formatFecha = (fecha: string): string => {
  if (!fecha) return '';
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
};

/** Cantidad de días entre hoy y una fecha ISO (yyyy-mm-dd) dada. Negativo si ya pasó. */
export const diasHasta = (fecha: string): number => {
  const hoy = new Date().toISOString().slice(0, 10);
  const msPorDia = 1000 * 60 * 60 * 24;
  return Math.round((new Date(`${fecha}T00:00:00`).getTime() - new Date(`${hoy}T00:00:00`).getTime()) / msPorDia);
};

/** Cantidad de días con su unidad en singular/plural (p.ej. "1 día", "6 días"). */
export const textoCantidadDias = (dias: number): string =>
  `${dias} ${dias === 1 ? 'día' : 'días'}`;
