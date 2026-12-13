/** Día calendario en UTC (`YYYY-MM-DD`): es como cuentan la cuota los proveedores. */
export function diaUtc(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** Medianoche UTC siguiente a `fecha`. */
export function proximaMedianocheUtc(fecha: Date): Date {
  return new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate() + 1));
}
