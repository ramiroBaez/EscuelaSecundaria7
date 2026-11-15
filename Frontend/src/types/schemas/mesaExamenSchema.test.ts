import { describe, expect, it } from 'vitest';
import { mesaExamenSchema } from './mesaExamenSchema';

describe('mesaExamenSchema', () => {
  const valido = {
    materiaId: '1',
    personalId: '2',
    fecha: '2026-12-10',
    hora: '09:00',
    cupo: '25',
  };

  it('acepta una mesa válida con cupo entre 1 y 100', () => {
    expect(mesaExamenSchema.safeParse({ ...valido, cupo: '1' }).success).toBe(true);
    expect(mesaExamenSchema.safeParse({ ...valido, cupo: '100' }).success).toBe(true);
  });

  it('rechaza campos obligatorios vacíos', () => {
    const sinMat = mesaExamenSchema.safeParse({ ...valido, materiaId: '' });
    expect(sinMat.success).toBe(false);
    if (!sinMat.success) expect(sinMat.error.issues[0].message).toBe('La materia es obligatoria');

    const sinPer = mesaExamenSchema.safeParse({ ...valido, personalId: '' });
    expect(sinPer.success).toBe(false);
    if (!sinPer.success) expect(sinPer.error.issues[0].message).toBe('El docente a cargo es obligatorio');

    const sinFecha = mesaExamenSchema.safeParse({ ...valido, fecha: '' });
    expect(sinFecha.success).toBe(false);
    if (!sinFecha.success) expect(sinFecha.error.issues[0].message).toBe('La fecha es obligatoria');

    const sinHora = mesaExamenSchema.safeParse({ ...valido, hora: '' });
    expect(sinHora.success).toBe(false);
    if (!sinHora.success) expect(sinHora.error.issues[0].message).toBe('La hora es obligatoria');
  });

  it('rechaza cupo vacío, no numérico o fuera de [1, 100]', () => {
    const vacio = mesaExamenSchema.safeParse({ ...valido, cupo: '' });
    expect(vacio.success).toBe(false);
    if (!vacio.success) expect(vacio.error.issues[0].message).toBe('El cupo es obligatorio');

    const letras = mesaExamenSchema.safeParse({ ...valido, cupo: 'muchos' });
    expect(letras.success).toBe(false);
    if (!letras.success) expect(letras.error.issues[0].message).toBe('Solo se permiten números');

    for (const cupo of ['0', '101']) {
      const fuera = mesaExamenSchema.safeParse({ ...valido, cupo });
      expect(fuera.success).toBe(false);
      if (!fuera.success) expect(fuera.error.issues[0].message).toBe('El cupo debe ser entre 1 y 100');
    }
  });
});
