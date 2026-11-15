import { describe, expect, it } from 'vitest';
import { bloqueHorarioSchema, bloqueLibreSchema } from './bloqueHorarioSchema';

describe('bloqueHorarioSchema', () => {
  const valido = { dia: 'Miercoles' as const, horaIni: '08:00', horaFin: '09:30' };

  it('acepta todos los días válidos de la semana (incluido Miercoles y Sabado sin tilde)', () => {
    for (const dia of ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'] as const) {
      expect(bloqueHorarioSchema.safeParse({ ...valido, dia }).success).toBe(true);
    }
  });

  it('rechaza un día inválido', () => {
    const r = bloqueHorarioSchema.safeParse({ ...valido, dia: 'Domingo' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe('El día es obligatorio');
  });

  it('rechaza horas vacías', () => {
    const sinIni = bloqueHorarioSchema.safeParse({ ...valido, horaIni: '' });
    expect(sinIni.success).toBe(false);
    if (!sinIni.success) expect(sinIni.error.issues[0].message).toBe('La hora de inicio es obligatoria');

    const sinFin = bloqueHorarioSchema.safeParse({ ...valido, horaFin: '' });
    expect(sinFin.success).toBe(false);
    if (!sinFin.success) expect(sinFin.error.issues[0].message).toBe('La hora de fin es obligatoria');
  });

  it('rechaza horaFin igual o anterior a horaIni apuntando al campo horaFin', () => {
    for (const horaFin of ['08:00', '07:30']) {
      const r = bloqueHorarioSchema.safeParse({ ...valido, horaFin });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].path).toEqual(['horaFin']);
        expect(r.error.issues[0].message).toBe('La hora de fin debe ser posterior a la hora de inicio');
      }
    }
  });
});

describe('bloqueLibreSchema', () => {
  const valido = { dias: ['Lunes', 'Viernes'] as const, horaIni: '13:00', horaFin: '17:00' };

  it('acepta uno o varios días con rango horario válido', () => {
    expect(bloqueLibreSchema.safeParse(valido).success).toBe(true);
  });

  it('rechaza lista de días vacía', () => {
    const r = bloqueLibreSchema.safeParse({ ...valido, dias: [] });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(['dias']);
      expect(r.error.issues[0].message).toBe('Seleccioná al menos un día');
    }
  });

  it('rechaza horaFin anterior o igual a horaIni', () => {
    const r = bloqueLibreSchema.safeParse({ ...valido, horaFin: '13:00' });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(['horaFin']);
      expect(r.error.issues[0].message).toBe('La hora de fin debe ser posterior a la hora de inicio');
    }
  });
});
