import { describe, expect, it } from 'vitest';
import { aulaSchema } from './aulaSchema';

const valido = { nombre: 'Aula 101', capacidad: '30' };

describe('aulaSchema', () => {
  it('acepta un aula con nombre y capacidad válidos en los extremos 1 y 200', () => {
    expect(aulaSchema.safeParse(valido).success).toBe(true);
    expect(aulaSchema.safeParse({ ...valido, capacidad: '1' }).success).toBe(true);
    expect(aulaSchema.safeParse({ ...valido, capacidad: '200' }).success).toBe(true);
  });

  it('rechaza un nombre vacío', () => {
    const r = aulaSchema.safeParse({ ...valido, nombre: '' });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(['nombre']);
      expect(r.error.issues[0].message).toBe('El nombre es obligatorio');
    }
  });

  it('rechaza capacidad vacía, no numérica o fuera de rango [1, 200]', () => {
    const vacia = aulaSchema.safeParse({ ...valido, capacidad: '' });
    expect(vacia.success).toBe(false);
    if (!vacia.success) expect(vacia.error.issues[0].message).toBe('La capacidad es obligatoria');

    const letras = aulaSchema.safeParse({ ...valido, capacidad: 'abc' });
    expect(letras.success).toBe(false);
    if (!letras.success) expect(letras.error.issues[0].message).toBe('Solo se permiten números');

    const cero = aulaSchema.safeParse({ ...valido, capacidad: '0' });
    expect(cero.success).toBe(false);
    if (!cero.success) expect(cero.error.issues[0].message).toBe('La capacidad debe ser entre 1 y 200');

    const exceso = aulaSchema.safeParse({ ...valido, capacidad: '201' });
    expect(exceso.success).toBe(false);
    if (!exceso.success) expect(exceso.error.issues[0].message).toBe('La capacidad debe ser entre 1 y 200');
  });
});
