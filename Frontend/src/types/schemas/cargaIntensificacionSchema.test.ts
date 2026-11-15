import { describe, expect, it } from 'vitest';
import { cargaIntensificacionSchema } from './cargaIntensificacionSchema';

describe('cargaIntensificacionSchema', () => {
  it('acepta calificaciones enteras entre 1 y 10', () => {
    expect(cargaIntensificacionSchema.safeParse({ calificacionFinal: '1' }).success).toBe(true);
    expect(cargaIntensificacionSchema.safeParse({ calificacionFinal: '7' }).success).toBe(true);
    expect(cargaIntensificacionSchema.safeParse({ calificacionFinal: '10' }).success).toBe(true);
  });

  it('rechaza campo vacío, caracteres no numéricos o valores fuera de [1, 10]', () => {
    const vacia = cargaIntensificacionSchema.safeParse({ calificacionFinal: '' });
    expect(vacia.success).toBe(false);
    if (!vacia.success) expect(vacia.error.issues[0].message).toBe('La calificación final es obligatoria');

    const decimal = cargaIntensificacionSchema.safeParse({ calificacionFinal: '7.5' });
    expect(decimal.success).toBe(false);
    if (!decimal.success) expect(decimal.error.issues[0].message).toBe('Solo se permiten números');

    for (const nota of ['0', '11']) {
      const fuera = cargaIntensificacionSchema.safeParse({ calificacionFinal: nota });
      expect(fuera.success).toBe(false);
      if (!fuera.success) expect(fuera.error.issues[0].message).toBe('La calificación debe ser entre 1 y 10');
    }
  });
});
