import { describe, expect, it } from 'vitest';
import { usuarioSchema } from './usuarioSchema';

describe('usuarioSchema', () => {
  it('acepta contraseñas de 8 o más caracteres y rechaza menores a 8', () => {
    expect(usuarioSchema.safeParse({ contrasenia: 'Clave123' }).success).toBe(true);
    const corta = usuarioSchema.safeParse({ contrasenia: '1234567' });
    expect(corta.success).toBe(false);
    if (!corta.success) {
      expect(corta.error.issues[0].message).toBe('La contraseña debe tener al menos 8 caracteres');
    }
  });
});
