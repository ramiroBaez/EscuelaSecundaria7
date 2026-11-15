import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calcularEdad,
  diasHasta,
  estaVigente,
  formatFecha,
  hoyISO,
  textoCantidadDias,
} from './fechas';

describe('fechas', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('formatFecha convierte ISO yyyy-mm-dd a dd/mm/yyyy y devuelve vacío para null', () => {
    expect(formatFecha(null)).toBe('');
    expect(formatFecha('')).toBe('');
    expect(formatFecha('2026-03-09')).toBe('09/03/2026');
  });

  it('hoyISO arma la fecha local con padding de 2 dígitos', () => {
    expect(hoyISO()).toBe('2026-06-15');
    vi.setSystemTime(new Date('2026-01-05T23:30:00'));
    expect(hoyISO()).toBe('2026-01-05');
  });

  it('calcularEdad respeta si ya cumplió años este año o todavía no', () => {
    expect(calcularEdad('2010-06-15')).toBe(16); // cumple hoy
    expect(calcularEdad('2010-06-14')).toBe(16); // ya cumplió
    expect(calcularEdad('2010-06-16')).toBe(15); // cumple mañana
  });

  it('diasHasta calcula diferencia positiva, cero y negativa en días', () => {
    expect(diasHasta('2026-06-15')).toBe(0);
    expect(diasHasta('2026-06-20')).toBe(5);
    expect(diasHasta('2026-06-10')).toBe(-5);
  });

  it('textoCantidadDias usa singular para 1 y plural para el resto', () => {
    expect(textoCantidadDias(1)).toBe('1 día');
    expect(textoCantidadDias(0)).toBe('0 días');
    expect(textoCantidadDias(6)).toBe('6 días');
  });

  it('estaVigente incluye extremos [fechaIni, fechaFin] y trata null/vacío como sin fecha de fin', () => {
    expect(estaVigente('2026-03-01', null)).toBe(true);
    expect(estaVigente('2026-06-15', '2026-06-15')).toBe(true);
    expect(estaVigente('2026-03-01', '2026-06-14')).toBe(false);
    expect(estaVigente('2026-06-16', null)).toBe(false);
  });
});
