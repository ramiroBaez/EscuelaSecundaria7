import { describe, expect, it } from 'vitest';
import { orientacionSchema } from './orientacionSchema';

describe('orientacionSchema', () => {
  it('acepta un nombre no vacío y rechaza vacío', () => {
    expect(orientacionSchema.safeParse({ nombre: 'Economía' }).success).toBe(true);
    const r = orientacionSchema.safeParse({ nombre: '' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe('El nombre es obligatorio');
  });
});
