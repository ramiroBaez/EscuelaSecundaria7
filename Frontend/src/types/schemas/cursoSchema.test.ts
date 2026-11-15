import { describe, expect, it } from 'vitest';
import { cursoSchema } from './cursoSchema';

describe('cursoSchema', () => {
  const cicloBasico = { nivel: '1', nombre: 'A', turno: 'Maniana' as const, orientacionId: '' };

  it('acepta niveles 1 a 3 sin orientacionId y niveles 4 a 6 con orientacionId', () => {
    for (const nivel of ['1', '2', '3']) {
      expect(cursoSchema.safeParse({ ...cicloBasico, nivel }).success).toBe(true);
    }
    for (const nivel of ['4', '5', '6']) {
      expect(cursoSchema.safeParse({ ...cicloBasico, nivel, orientacionId: '2' }).success).toBe(true);
    }
  });

  it('exige orientacionId para 4to, 5to y 6to año (superRefine)', () => {
    for (const nivel of ['4', '5', '6']) {
      const r = cursoSchema.safeParse({ ...cicloBasico, nivel, orientacionId: '' });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].path).toEqual(['orientacionId']);
        expect(r.error.issues[0].message).toBe('La orientación es obligatoria para 4to, 5to y 6to año');
      }
    }
  });

  it('rechaza nivel vacío, no numérico o fuera de [1, 6]', () => {
    const vacio = cursoSchema.safeParse({ ...cicloBasico, nivel: '' });
    expect(vacio.success).toBe(false);
    if (!vacio.success) expect(vacio.error.issues[0].message).toBe('El nivel es obligatorio');

    const letras = cursoSchema.safeParse({ ...cicloBasico, nivel: 'uno' });
    expect(letras.success).toBe(false);
    if (!letras.success) expect(letras.error.issues[0].message).toBe('Solo se permiten números');

    for (const nivel of ['0', '7']) {
      const fuera = cursoSchema.safeParse({ ...cicloBasico, nivel });
      expect(fuera.success).toBe(false);
      if (!fuera.success) expect(fuera.error.issues[0].message).toBe('El nivel debe ser entre 1 y 6');
    }
  });

  it('exige que el nombre sea una única letra mayúscula y turno válido', () => {
    expect(cursoSchema.safeParse({ ...cicloBasico, nombre: 'AB' }).success).toBe(false);
    const minus = cursoSchema.safeParse({ ...cicloBasico, nombre: 'a' });
    expect(minus.success).toBe(false);
    if (!minus.success) expect(minus.error.issues[0].message).toBe('El nombre debe ser una única letra');

    const malTurno = cursoSchema.safeParse({ ...cicloBasico, turno: 'Mañana' });
    expect(malTurno.success).toBe(false);
    if (!malTurno.success) expect(malTurno.error.issues[0].message).toBe('El turno es obligatorio');
  });
});
