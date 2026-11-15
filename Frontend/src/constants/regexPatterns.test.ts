import { describe, expect, it } from 'vitest';
import {
  CUIL_REGEX,
  EMAIL_REGEX,
  SOLO_LETRAS,
  SOLO_LETRAS_SIMPLE,
  SOLO_NUMEROS,
} from './regexPatterns';

describe('regexPatterns', () => {
  it('SOLO_LETRAS admite tildes, ñ, diéresis, espacios, apóstrofo y guion', () => {
    expect(SOLO_LETRAS.test("María O'Brien-López")).toBe(true);
    expect(SOLO_LETRAS.test('Güemes')).toBe(true);
    expect(SOLO_LETRAS.test('Juan 2')).toBe(false);
  });

  it('SOLO_LETRAS_SIMPLE rechaza apóstrofos, guiones y dígitos', () => {
    expect(SOLO_LETRAS_SIMPLE.test('Argentina')).toBe(true);
    expect(SOLO_LETRAS_SIMPLE.test('Estados Unidos')).toBe(true);
    expect(SOLO_LETRAS_SIMPLE.test("O'Brien")).toBe(false);
    expect(SOLO_LETRAS_SIMPLE.test('Argen-tina')).toBe(false);
  });

  it('EMAIL_REGEX valida emails con dominio y extensión de al menos 2 letras', () => {
    expect(EMAIL_REGEX.test('adiaz@ees7.edu.ar')).toBe(true);
    expect(EMAIL_REGEX.test('docente.1+test@mail.com')).toBe(true);
    expect(EMAIL_REGEX.test('sin-arroba.com')).toBe(false);
    expect(EMAIL_REGEX.test('a@b.c')).toBe(false);
  });

  it('CUIL_REGEX exige formato XX-XXXXXXXX-X o XX-XXXXXXX-X', () => {
    expect(CUIL_REGEX.test('20-12345678-9')).toBe(true);
    expect(CUIL_REGEX.test('27-9123456-4')).toBe(true);
    expect(CUIL_REGEX.test('20123456789')).toBe(false);
    expect(CUIL_REGEX.test('20-123456-9')).toBe(false);
  });

  it('SOLO_NUMEROS solo acepta dígitos positivos sin espacios ni signos', () => {
    expect(SOLO_NUMEROS.test('0123456789')).toBe(true);
    expect(SOLO_NUMEROS.test('-10')).toBe(false);
    expect(SOLO_NUMEROS.test('12.5')).toBe(false);
    expect(SOLO_NUMEROS.test('')).toBe(false);
  });
});
