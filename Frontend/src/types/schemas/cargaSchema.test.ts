import { describe, expect, it } from 'vitest';
import { crearCargaSchema } from './cargaSchema';

describe('crearCargaSchema', () => {
  it('en tipo Numerica e Intensificacion permite vacío y notas enteras de 1 a 10', () => {
    for (const tipo of ['Numerica', 'Intensificacion'] as const) {
      const schema = crearCargaSchema(tipo, 20);
      expect(schema.safeParse({ calificacion: '', inasistencias: '' }).success).toBe(true);
      expect(schema.safeParse({ calificacion: '1', inasistencias: '0' }).success).toBe(true);
      expect(schema.safeParse({ calificacion: '10', inasistencias: '20' }).success).toBe(true);

      const fuera = schema.safeParse({ calificacion: '11', inasistencias: '' });
      expect(fuera.success).toBe(false);
      if (!fuera.success) expect(fuera.error.issues[0].message).toBe('La calificación debe ser entre 1 y 10');

      const noNum = schema.safeParse({ calificacion: 'TEA', inasistencias: '' });
      expect(noNum.success).toBe(false);
      if (!noNum.success) expect(noNum.error.issues[0].message).toBe('Solo se permiten números');
    }
  });

  it('en tipo Valorativa solo acepta vacío o TEA/TEP/TED', () => {
    const schema = crearCargaSchema('Valorativa', 10);
    for (const val of ['', 'TEA', 'TEP', 'TED']) {
      expect(schema.safeParse({ calificacion: val, inasistencias: '' }).success).toBe(true);
    }
    const inv = schema.safeParse({ calificacion: '8', inasistencias: '' });
    expect(inv.success).toBe(false);
    if (!inv.success) expect(inv.error.issues[0].message).toBe('Calificación inválida');
  });

  it('valida que las inasistencias sean numéricas y no superen cantidadClases cuando > 0', () => {
    const schema = crearCargaSchema('Numerica', 15);
    const sup = schema.safeParse({ calificacion: '7', inasistencias: '16' });
    expect(sup.success).toBe(false);
    if (!sup.success) {
      expect(sup.error.issues[0].message).toBe('Las inasistencias no pueden superar la cantidad de clases dictadas (15)');
    }

    const noNum = schema.safeParse({ calificacion: '7', inasistencias: 'dos' });
    expect(noNum.success).toBe(false);
    if (!noNum.success) expect(noNum.error.issues[0].message).toBe('Solo se permiten números');

    // Si cantidadClases <= 0 no bloquea por tope
    const sinTope = crearCargaSchema('Numerica', 0);
    expect(sinTope.safeParse({ calificacion: '7', inasistencias: '5' }).success).toBe(true);
  });
});
