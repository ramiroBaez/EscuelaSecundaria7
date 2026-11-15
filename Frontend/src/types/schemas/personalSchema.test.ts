import { describe, expect, it } from 'vitest';
import { horarioSchema, personalSchema } from './personalSchema';

describe('personalSchema', () => {
  const valido = {
    apellido: 'Fernández',
    nombre: 'Lucía',
    email: 'lfernandez@ees7.edu.ar',
    dni: '30123456',
    cuil: '27-30123456-4',
    telefono: '1155551234',
  };

  it('acepta datos válidos del docente/personal', () => {
    expect(personalSchema.safeParse(valido).success).toBe(true);
  });

  it('rechaza apellido/nombre con números, DNI fuera de 7-8 dígitos, CUIL/email/teléfono inválidos', () => {
    expect(personalSchema.safeParse({ ...valido, apellido: 'Gomez2' }).success).toBe(false);
    expect(personalSchema.safeParse({ ...valido, dni: '123456' }).success).toBe(false);
    expect(personalSchema.safeParse({ ...valido, cuil: '30123456' }).success).toBe(false);
    expect(personalSchema.safeParse({ ...valido, email: 'sin-arroba' }).success).toBe(false);
    expect(personalSchema.safeParse({ ...valido, telefono: 'abc' }).success).toBe(false);
  });
});

describe('horarioSchema', () => {
  const base = {
    tipoCargo: 'Profesor' as const,
    situacionRevista: 'Titular' as const,
    fechaIni: '2026-03-01',
    fechaFin: '',
  };

  it('acepta asignación vigente sin fechaFin o con fechaFin posterior a fechaIni', () => {
    expect(horarioSchema.safeParse(base).success).toBe(true);
    expect(horarioSchema.safeParse({ ...base, fechaFin: '2026-12-31' }).success).toBe(true);
  });

  it('rechaza fechaFin igual o anterior a fechaIni', () => {
    for (const fechaFin of ['2026-03-01', '2026-02-15']) {
      const r = horarioSchema.safeParse({ ...base, fechaFin });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].path).toEqual(['fechaFin']);
        expect(r.error.issues[0].message).toBe('La fecha de fin debe ser posterior a la fecha de inicio');
      }
    }
  });

  it('rechaza tipoCargo o situacionRevista fuera del enum', () => {
    const malCargo = horarioSchema.safeParse({ ...base, tipoCargo: 'Docente' });
    expect(malCargo.success).toBe(false);
    if (!malCargo.success) expect(malCargo.error.issues[0].message).toBe('El tipo de cargo es obligatorio');

    const malSit = horarioSchema.safeParse({ ...base, situacionRevista: 'Contratado' });
    expect(malSit.success).toBe(false);
    if (!malSit.success) expect(malSit.error.issues[0].message).toBe('La situación de revista es obligatoria');
  });
});
