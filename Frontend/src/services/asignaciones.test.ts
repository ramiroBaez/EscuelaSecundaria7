import { afterEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from './api';
import { sincronizarAsignaciones } from './asignaciones';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { HorarioForm } from '../types/formTypes/personalFormTypes';

describe('servicios/asignaciones - sincronizarAsignaciones', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('manda todas las asignaciones en un único PUT, resuelve bloques de Profesor y reutiliza/crea bloques libres sin mandar titularId', async () => {
    const bloques: BloqueHorario[] = [
      { id: 1, cursadaId: 5, cursada: null, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' },
      { id: 2, cursadaId: 5, cursada: null, dia: 'Miercoles', horaIni: '08:00', horaFin: '09:00' },
      { id: 4, cursadaId: 6, cursada: null, dia: 'Viernes', horaIni: '08:00', horaFin: '09:00' },
      { id: 3, cursadaId: null, cursada: null, dia: 'Lunes', horaIni: '13:00', horaFin: '17:00' },
    ];

    const horarios: HorarioForm[] = [
      {
        id: 10,
        tipoCargo: 'Profesor',
        situacionRevista: 'Titular',
        fechaIni: '2026-03-01',
        fechaFin: '',
        cursadaIds: [5, 6],
        bloquesLibres: [],
        cursoIds: [],
      },
      {
        tipoCargo: 'Preceptor',
        situacionRevista: 'Provisional',
        fechaIni: '2026-03-01',
        fechaFin: '2026-12-31',
        cursadaIds: [],
        bloquesLibres: [{ dias: ['Lunes', 'Martes'], horaIni: '13:00', horaFin: '17:00' }],
        cursoIds: [4, 7],
      },
    ];

    const calls: Array<{ path: string; init?: RequestInit }> = [];
    vi.spyOn(apiModule, 'apiFetch').mockImplementation(async (path, init) => {
      calls.push({ path, init });
      if (path === '/bloques-horarios') {
        return { id: 50, cursadaId: null, cursada: null, dia: 'Martes', horaIni: '13:00', horaFin: '17:00' };
      }
      if (path === '/personal/77/asignaciones') return [{ id: 10 }, { id: 11 }];
      return undefined;
    });

    const res = await sincronizarAsignaciones(77, horarios, bloques);

    expect(res).toEqual([{ id: 10 }, { id: 11 }]);

    // Solo crea Martes (Lunes id:3 se reutiliza) y lo agrega a bloques para reutilizarlo después.
    expect(calls[0]).toEqual({
      path: '/bloques-horarios',
      init: {
        method: 'POST',
        body: JSON.stringify({ dia: 'Martes', horaIni: '13:00', horaFin: '17:00' }),
      },
    });
    expect(bloques.some(b => b.id === 50)).toBe(true);

    // Todas las asignaciones viajan en un único PUT: la que tiene id se actualiza, la nueva se crea
    // y las que no vienen (99) las borra el back en la misma transacción.
    expect(calls[1].path).toBe('/personal/77/asignaciones');
    expect(calls[1].init?.method).toBe('PUT');
    const { asignaciones } = JSON.parse(String(calls[1].init?.body));
    expect(asignaciones).toEqual([
      {
        id: 10,
        tipoCargo: 'Profesor',
        situacionRevista: 'Titular',
        fechaIni: '2026-03-01',
        fechaFin: null,
        bloqueHorarioIds: [1, 2, 4],
        cursoIds: [],
      },
      {
        tipoCargo: 'Preceptor',
        situacionRevista: 'Provisional',
        fechaIni: '2026-03-01',
        fechaFin: '2026-12-31',
        bloqueHorarioIds: [3, 50],
        cursoIds: [4, 7],
      },
    ]);
    expect(asignaciones[0]).not.toHaveProperty('titularId');
  });
});
