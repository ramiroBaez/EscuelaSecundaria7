import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contactoEmergenciaSchema, estudianteSchema } from './estudianteSchema';

describe('contactoEmergenciaSchema', () => {
  const valido = {
    nombre: 'Laura',
    apellido: 'Sosa',
    dni: '28123456',
    cuil: '27-28123456-4',
    email: 'laura@mail.com',
    telefono: '1155551234',
  };

  it('acepta un contacto válido con DNI de 7 u 8 dígitos', () => {
    expect(contactoEmergenciaSchema.safeParse(valido).success).toBe(true);
    expect(contactoEmergenciaSchema.safeParse({ ...valido, dni: '9123456', cuil: '27-9123456-4' }).success).toBe(true);
  });

  it('rechaza DNI fuera de 7-8 dígitos, CUIL inválido o email inválido', () => {
    const dniCorto = contactoEmergenciaSchema.safeParse({ ...valido, dni: '123456' });
    expect(dniCorto.success).toBe(false);
    if (!dniCorto.success) expect(dniCorto.error.issues[0].message).toBe('El DNI debe tener entre 7 y 8 dígitos');

    const malCuil = contactoEmergenciaSchema.safeParse({ ...valido, cuil: '27281234564' });
    expect(malCuil.success).toBe(false);
    if (!malCuil.success) expect(malCuil.error.issues[0].message).toBe('Formato inválido. Usá XX-XXXXXXXX-X');

    const malEmail = contactoEmergenciaSchema.safeParse({ ...valido, email: 'mal' });
    expect(malEmail.success).toBe(false);
    if (!malEmail.success) expect(malEmail.error.issues[0].message).toBe('Email inválido');
  });
});

describe('estudianteSchema', () => {
  const base = {
    apellido: "O'Brien",
    nombre: 'Sofía García-López',
    dni: '48123456',
    cuil: '27-48123456-9',
    email: 'sofia@ees7.edu.ar',
    telefono: '1144445555',
    fechaNacimiento: '2010-05-10',
    folio: '12',
    libro: '3',
    nacionalidad: 'Argentina',
    calle: 'Av Siempreviva',
    numero: '742',
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('acepta datos válidos incluyendo apóstrofos y guiones en nombre/apellido', () => {
    expect(estudianteSchema.safeParse(base).success).toBe(true);
  });

  it('rechaza fecha de nacimiento futura y menores de 12 años, aceptando exactamente 12 años', () => {
    const futura = estudianteSchema.safeParse({ ...base, fechaNacimiento: '2026-06-16' });
    expect(futura.success).toBe(false);
    if (!futura.success) expect(futura.error.issues[0].message).toBe('La fecha no puede ser futura');

    const menor12 = estudianteSchema.safeParse({ ...base, fechaNacimiento: '2014-06-16' });
    expect(menor12.success).toBe(false);
    if (!menor12.success) expect(menor12.error.issues[0].message).toBe('El estudiante debe tener al menos 12 años');

    expect(estudianteSchema.safeParse({ ...base, fechaNacimiento: '2014-06-15' }).success).toBe(true);
  });

  it('rechaza números en apellido/nombre y guiones en nacionalidad', () => {
    expect(estudianteSchema.safeParse({ ...base, apellido: 'Perez123' }).success).toBe(false);
    expect(estudianteSchema.safeParse({ ...base, nacionalidad: 'Argen-tina' }).success).toBe(false);
  });
});
