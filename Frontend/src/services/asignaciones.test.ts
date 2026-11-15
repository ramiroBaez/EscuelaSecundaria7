import { afterEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from './api';
import { sincronizarAsignaciones } from './asignaciones';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { HorarioForm } from '../types/formTypes/personalFormTypes';

describe('servicios/asignaciones - sincronizarAsignaciones', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('borra asignaciones removidas, resuelve bloques de Profesor y reutiliza/crea bloques libres sin mandar titularId', async () => {
    const existentes = [{ id: 99 }, { id: 10 }] as AsignacionHoraria[];
    const bloques: BloqueHorario[] = [
      { id: 1, cursadaId: 5, cursada: null, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' },
      { id: 2, cursadaId: 5, cursada: null, dia: 'Miercoles', horaIni: '08:00', horaFin: '09:00' },
      { id: 3, cursadaId: null, cursada: null, dia: 'Lunes', horaIni: '13:00', horaFin: '17:00' },
    ];

    const horarios: HorarioForm[] = [
      {
        id: 10,
        tipoCargo: 'Profesor',
        situacionRevista: 'Titular',
        fechaIni: '2026-03-01',
        fechaFin: '',
        cursadaId: '5',
        bloquesLibres: [],
        cursoIds: [],
      },
      {
        tipoCargo: 'Preceptor',
        situacionRevista: 'Provisional',
        fechaIni: '2026-03-01',
        fechaFin: '2026-12-31',
        cursadaId: '',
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
      if (path === '/asignaciones-horarias/10') return { id: 10 };
      if (path === '/asignaciones-horarias') return { id: 11 };
      return undefined;
    });

    const res = await sincronizarAsignaciones(77, existentes, horarios, bloques);

    expect(res).toEqual([{ id: 10 }, { id: 11 }]);
    expect(calls[0]).toEqual({ path: '/asignaciones-horarias/99', init: { method: 'DELETE' } });

    expect(calls[1].path).toBe('/asignaciones-horarias/10');
    expect(calls[1].init?.method).toBe('PUT');
    const bodyProf = JSON.parse(String(calls[1].init?.body));
    expect(bodyProf).toEqual({
      personalId: 77,
      tipoCargo: 'Profesor',
      situacionRevista: 'Titular',
      fechaIni: '2026-03-01',
      fechaFin: null,
      bloqueHorarioIds: [1, 2],
      cursoIds: [],
    });
    expect(bodyProf).not.toHaveProperty('titularId');

    // Solo crea Martes (Lunes id:3 se reutiliza)
    expect(calls[2]).toEqual({
      path: '/bloques-horarios',
      init: {
        method: 'POST',
        body: JSON.stringify({ dia: 'Martes', horaIni: '13:00', horaFin: '17:00' }),
      },
    });
    // Lo agrega a bloques para reutilización posterior
    expect(bloques.some(b => b.id === 50)).toBe(true);

    expect(calls[3].path).toBe('/asignaciones-horarias');
    expect(calls[3].init?.method).toBe('POST');
    expect(JSON.parse(String(calls[3].init?.body))).toEqual({
      personalId: 77,
      tipoCargo: 'Preceptor',
      situacionRevista: 'Provisional',
      fechaIni: '2026-03-01',
      fechaFin: '2026-12-31',
      bloqueHorarioIds: [3, 50],
      cursoIds: [4, 7],
    });
  });
});
