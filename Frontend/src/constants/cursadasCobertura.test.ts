import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Cursada } from '../types/Cursada';
import {
  asignacionPreceptorDeCurso,
  asignacionQueCubreCursada,
  cursadasDisponiblesParaHorario,
} from './cursadasCobertura';

const horarioBase = (parcial: Partial<AsignacionHoraria>): AsignacionHoraria =>
  ({
    id: 1,
    personalId: 10,
    personal: {} as AsignacionHoraria['personal'],
    tipoCargo: 'Profesor',
    situacionRevista: 'Titular',
    fechaIni: '2026-03-01',
    fechaFin: null,
    titularId: null,
    titular: null,
    bloquesHorarios: [],
    cursos: [],
    ...parcial,
  }) as AsignacionHoraria;

const cursadaBase = (id: number, cicloLectivoId: number): Cursada =>
  ({
    id,
    cantidadClases: 20,
    tipo: 'Curricular',
    cursoId: 1,
    materiaId: 1,
    aulaId: 1,
    cicloLectivoId,
    curso: {} as Cursada['curso'],
    materia: {} as Cursada['materia'],
    aula: {} as Cursada['aula'],
    cicloLectivo: {} as Cursada['cicloLectivo'],
  }) as Cursada;

describe('cursadasCobertura', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asignacionQueCubreCursada detecta profesor vigente y respeta personalIdExcluido', () => {
    const horarios: AsignacionHoraria[] = [
      horarioBase({
        id: 1,
        personalId: 10,
        fechaFin: '2026-05-01', // vencida
        bloquesHorarios: [{ id: 1, cursadaId: 100, cursada: null, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' }],
      }),
      horarioBase({
        id: 2,
        personalId: 20,
        bloquesHorarios: [{ id: 2, cursadaId: 100, cursada: null, dia: 'Martes', horaIni: '08:00', horaFin: '09:00' }],
      }),
    ];

    expect(asignacionQueCubreCursada(100, horarios)?.id).toBe(2);
    expect(asignacionQueCubreCursada(100, horarios, 20)).toBeUndefined();
    expect(asignacionQueCubreCursada(999, horarios)).toBeUndefined();
  });

  it('asignacionPreceptorDeCurso encuentra al preceptor vigente a cargo del curso', () => {
    const horarios: AsignacionHoraria[] = [
      horarioBase({
        id: 3,
        tipoCargo: 'Preceptor',
        fechaFin: '2026-04-01', // vencida
        cursos: [{ id: 5, nivel: 1, nombre: 'A', turno: 'Maniana', activo: true, orientacionId: null, orientacion: null }],
      }),
      horarioBase({
        id: 4,
        tipoCargo: 'Preceptor',
        cursos: [{ id: 5, nivel: 1, nombre: 'A', turno: 'Maniana', activo: true, orientacionId: null, orientacion: null }],
      }),
    ];

    expect(asignacionPreceptorDeCurso(5, horarios)?.id).toBe(4);
    expect(asignacionPreceptorDeCurso(9, horarios)).toBeUndefined();
  });

  it('cursadasDisponiblesParaHorario filtra por ciclo actual y excluye cursadas cubiertas por otro profesor', () => {
    const cursadas = [cursadaBase(100, 3), cursadaBase(101, 3), cursadaBase(102, 2)];
    const horarios = [
      horarioBase({
        id: 10,
        personalId: 30,
        bloquesHorarios: [{ id: 5, cursadaId: 100, cursada: null, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' }],
      }),
    ];

    const libres = cursadasDisponiblesParaHorario(cursadas, 3, horarios);
    expect(libres.map(c => c.id)).toEqual([101]);

    // Excluyendo al propio profesor (edición de su ficha), vuelve a verse la 100
    const editandoPropio = cursadasDisponiblesParaHorario(cursadas, 3, horarios, 30);
    expect(editandoPropio.map(c => c.id)).toEqual([100, 101]);
  });
});
