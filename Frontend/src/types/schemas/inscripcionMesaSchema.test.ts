import { describe, expect, it } from 'vitest';
import { inscripcionMesaSchema, notaMesaSchema } from './inscripcionMesaSchema';

describe('inscripcionMesaSchema', () => {
  it('acepta estudianteDni no vacío y rechaza vacío', () => {
    expect(inscripcionMesaSchema.safeParse({ estudianteDni: '45123456' }).success).toBe(true);
    const r = inscripcionMesaSchema.safeParse({ estudianteDni: '' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe('Seleccioná un egresado');
  });
});

describe('notaMesaSchema', () => {
  it('acepta notas enteras de 1 a 10', () => {
    expect(notaMesaSchema.safeParse({ nota: '1' }).success).toBe(true);
    expect(notaMesaSchema.safeParse({ nota: '10' }).success).toBe(true);
  });

  it('rechaza vacío, no numérico y valores fuera de [1, 10]', () => {
    const vacia = notaMesaSchema.safeParse({ nota: '' });
    expect(vacia.success).toBe(false);
    if (!vacia.success) expect(vacia.error.issues[0].message).toBe('La nota es obligatoria');

    const letras = notaMesaSchema.safeParse({ nota: 'diez' });
    expect(letras.success).toBe(false);
    if (!letras.success) expect(letras.error.issues[0].message).toBe('Solo se permiten números');

    for (const nota of ['0', '11']) {
      const fuera = notaMesaSchema.safeParse({ nota });
      expect(fuera.success).toBe(false);
      if (!fuera.success) expect(fuera.error.issues[0].message).toBe('La nota debe ser entre 1 y 10');
    }
  });
});
