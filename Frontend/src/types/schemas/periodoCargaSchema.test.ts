import { describe, expect, it } from 'vitest';
import { periodoCargaSchema } from './periodoCargaSchema';

describe('periodoCargaSchema', () => {
  const valido = {
    descripcion: '1er Cuatrimestre',
    tipo: 'Numerica' as const,
    fechaIni: '2026-04-01',
    fechaFin: '2026-06-30',
  };

  it('acepta los tres tipos válidos con fechaFin posterior a fechaIni', () => {
    for (const tipo of ['Numerica', 'Valorativa', 'Intensificacion'] as const) {
      expect(periodoCargaSchema.safeParse({ ...valido, tipo }).success).toBe(true);
    }
  });

  it('rechaza descripción vacía o tipo inválido', () => {
    const sinDesc = periodoCargaSchema.safeParse({ ...valido, descripcion: '' });
    expect(sinDesc.success).toBe(false);
    if (!sinDesc.success) expect(sinDesc.error.issues[0].message).toBe('La descripción es obligatoria');

    const malTipo = periodoCargaSchema.safeParse({ ...valido, tipo: 'Otro' });
    expect(malTipo.success).toBe(false);
    if (!malTipo.success) expect(malTipo.error.issues[0].message).toBe('El tipo es obligatorio');
  });

  it('rechaza fechaFin igual o anterior a fechaIni', () => {
    for (const fechaFin of ['2026-04-01', '2026-03-01']) {
      const r = periodoCargaSchema.safeParse({ ...valido, fechaFin });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].path).toEqual(['fechaFin']);
        expect(r.error.issues[0].message).toBe('La fecha de fin debe ser posterior a la fecha de inicio');
      }
    }
  });
});
