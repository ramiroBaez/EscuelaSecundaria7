/** Esperas entre reintentos: 30 s, 2 min, 10 min, 30 min y 2 h (la última se repite). */
export const ESPERAS_MS = [30_000, 120_000, 600_000, 1_800_000, 7_200_000];
const VARIACION = 0.2;

/** Espera tras el intento número `intentos` (desde 1), con ±20 % de azar. */
export function esperaDeReintento(intentos: number, azar: () => number = Math.random): number {
  const base = ESPERAS_MS[Math.min(Math.max(intentos, 1), ESPERAS_MS.length) - 1];
  return Math.round(base * (1 + VARIACION * (azar() * 2 - 1)));
}
