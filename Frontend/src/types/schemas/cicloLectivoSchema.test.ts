import { describe, expect, it } from 'vitest';
import { cicloLectivoSchema } from './cicloLectivoSchema';

describe('cicloLectivoSchema', () => {
  it('acepta fechas válidas en orden cronológico', () => {
    expect(cicloLectivoSchema.safeParse({ fechaIni: '2026-03-01', fechaFin: '2026-12-15' }).success).toBe(true);
  });

  it('rechaza fechas obligatorias vacías', () => {
    const sinIni = cicloLectivoSchema.safeParse({ fechaIni: '', fechaFin: '2026-12-15' });
    expect(sinIni.success).toBe(false);
    if (!sinIni.success) expect(sinIni.error.issues[0].message).toBe('La fecha de inicio es obligatoria');

    const sinFin = cicloLectivoSchema.safeParse({ fechaIni: '2026-03-01', fechaFin: '' });
    expect(sinFin.success).toBe(false);
    if (!sinFin.success) expect(sinFin.error.issues[0].message).toBe('La fecha de fin es obligatoria');
  });

  it('rechaza fechaFin igual o anterior a fechaIni', () => {
    for (const fechaFin of ['2026-03-01', '2026-02-01']) {
      const r = cicloLectivoSchema.safeParse({ fechaIni: '2026-03-01', fechaFin });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].path).toEqual(['fechaFin']);
        expect(r.error.issues[0].message).toBe('La fecha de fin debe ser posterior a la fecha de inicio');
      }
    }
  });
});
