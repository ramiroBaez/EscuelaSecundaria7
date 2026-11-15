import { describe, expect, it } from 'vitest';
import {
  cargoDeMayorJerarquia,
  JERARQUIA_CARGOS,
  rolesDeCargos,
  TIPO_CARGO_OPCIONES,
} from './cargoJerarquia';

describe('cargoJerarquia', () => {
  it('TIPO_CARGO_OPCIONES prioriza Profesor y Preceptor y conserva todos los cargos', () => {
    expect(TIPO_CARGO_OPCIONES[0]).toBe('Profesor');
    expect(TIPO_CARGO_OPCIONES[1]).toBe('Preceptor');
    expect(new Set(TIPO_CARGO_OPCIONES)).toEqual(new Set(JERARQUIA_CARGOS));
  });

  it('cargoDeMayorJerarquia selecciona el cargo de mayor jerarquía institucional', () => {
    expect(cargoDeMayorJerarquia([])).toBeUndefined();
    const res = cargoDeMayorJerarquia([
      { tipo: 'Profesor' as const, id: 1 },
      { tipo: 'Preceptor' as const, id: 2 },
      { tipo: 'Vicedirectivo' as const, id: 3 },
    ]);
    expect(res).toEqual({ tipo: 'Vicedirectivo', id: 3 });
  });

  it('rolesDeCargos mapea Profesor a Docente, omite Auxiliar y elimina duplicados', () => {
    expect(rolesDeCargos(['Profesor', 'Auxiliar', 'Profesor', 'Preceptor', 'Directivo'])).toEqual([
      'Docente',
      'Preceptor',
      'Directivo',
    ]);
    expect(rolesDeCargos(['Auxiliar'])).toEqual([]);
  });
});
