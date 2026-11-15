import { describe, expect, it } from 'vitest';
import { materiaSchema } from './materiaSchema';

describe('materiaSchema', () => {
  it('acepta nombre no vacío y niveles de 1 a 6', () => {
    for (const nivel of ['1', '6']) {
      expect(materiaSchema.safeParse({ nombre: 'Matemática', nivel }).success).toBe(true);
    }
  });

  it('rechaza nombre vacío y nivel inválido', () => {
    const sinNombre = materiaSchema.safeParse({ nombre: '', nivel: '1' });
    expect(sinNombre.success).toBe(false);
    if (!sinNombre.success) expect(sinNombre.error.issues[0].message).toBe('El nombre es obligatorio');

    const sinNivel = materiaSchema.safeParse({ nombre: 'Matemática', nivel: '' });
    expect(sinNivel.success).toBe(false);
    if (!sinNivel.success) expect(sinNivel.error.issues[0].message).toBe('El nivel es obligatorio');

    const letras = materiaSchema.safeParse({ nombre: 'Matemática', nivel: 'A' });
    expect(letras.success).toBe(false);
    if (!letras.success) expect(letras.error.issues[0].message).toBe('Solo se permiten números');

    for (const nivel of ['0', '7']) {
      const fuera = materiaSchema.safeParse({ nombre: 'Matemática', nivel });
      expect(fuera.success).toBe(false);
      if (!fuera.success) expect(fuera.error.issues[0].message).toBe('El nivel debe ser entre 1 y 6');
    }
  });
});
