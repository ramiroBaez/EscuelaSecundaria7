import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import { usePersonalModal } from './usePersonalModal';

function llenarPersonalBase(hook: ReturnType<typeof usePersonalModal>) {
  hook.handleChange('apellido', 'Ledesma');
  hook.handleChange('nombre', 'Tomás');
  hook.handleChange('email', 'tledesma@ees7.edu.ar');
  hook.handleChange('dni', '31123456');
  hook.handleChange('cuil', '20311234567');
  hook.handleChange('telefono', '1155551234');
}

describe('usePersonalModal', () => {
  it('al cambiar tipoCargo reinicia selecciones previas (cursadas, cursos, bloquesLibres)', () => {
    const { result } = renderHook(() => usePersonalModal());

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleHorarioChange(0, 'tipoCargo', 'Preceptor');
      result.current.handleToggleCursoHorario(0, 3);
      result.current.handleToggleCursoHorario(0, 4);
    });
    expect(result.current.form.horarios[0].cursoIds).toEqual([3, 4]);

    // Toggle desmarca
    act(() => result.current.handleToggleCursoHorario(0, 3));
    expect(result.current.form.horarios[0].cursoIds).toEqual([4]);

    // Cambiar a Profesor limpia cursoIds
    act(() => result.current.handleHorarioChange(0, 'tipoCargo', 'Profesor'));
    expect(result.current.form.horarios[0].cursoIds).toEqual([]);
  });

  it('valida cursada obligatoria para Profesor y cursos + bloques libres sin solapamiento para Preceptor', () => {
    const { result } = renderHook(() => usePersonalModal());

    act(() => result.current.abrirModalNuevo());
    act(() => {
      llenarPersonalBase(result.current);
      result.current.handleHorarioChange(0, 'tipoCargo', 'Profesor');
      result.current.handleHorarioChange(0, 'situacionRevista', 'Titular');
      result.current.handleHorarioChange(0, 'fechaIni', '2026-03-01');
    });

    let ok = true;
    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(false);
    expect(result.current.erroresHorarios[0].cursadaIds).toBe('Seleccioná al menos una cursada');

    // Cambiar a Preceptor sin cursos ni bloques válidos
    act(() => {
      result.current.handleHorarioChange(0, 'tipoCargo', 'Preceptor');
      result.current.handleHorarioChange(0, 'situacionRevista', 'Titular');
      result.current.handleHorarioChange(0, 'fechaIni', '2026-03-01');
      result.current.handleDiasBloqueLibreChange(0, 0, ['Lunes']);
      result.current.handleBloqueLibreChange(0, 0, 'horaIni', '08:00');
      result.current.handleBloqueLibreChange(0, 0, 'horaFin', '12:00');
    });

    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(false);
    expect(result.current.erroresHorarios[0].cursoIds).toBe('Debe asignar al menos un curso');

    // Agregar segundo bloque libre superpuesto el mismo día -> error de solapamiento
    act(() => {
      result.current.handleToggleCursoHorario(0, 1);
      result.current.agregarBloqueLibre(0);
    });
    act(() => {
      result.current.handleDiasBloqueLibreChange(0, 1, ['Lunes', 'Martes']);
      result.current.handleBloqueLibreChange(0, 1, 'horaIni', '10:00');
      result.current.handleBloqueLibreChange(0, 1, 'horaFin', '13:00');
    });

    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(false);
    expect(result.current.erroresBloquesLibres[0][0].horaIni).toBe(
      'Se superpone con otro bloque horario en algún día en común',
    );

    act(() => result.current.eliminarBloqueLibre(0, 1));
    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(true);
  });

  it('reconstruye asignaciones existentes en abrirModalEdicion para Profesor y cargos no docentes', () => {
    const { result } = renderHook(() => usePersonalModal());
    const personal = {
      id: 7,
      apellido: 'Fernández',
      nombre: 'Lucía',
      email: 'lfernandez@ees7.edu.ar',
      dni: 30111222,
      cuil: '27-30111222-4',
      telefono: '1144445555',
      activo: true,
    } as Personal;

    const asignaciones: AsignacionHoraria[] = [
      {
        id: 1,
        personalId: 7,
        personal,
        tipoCargo: 'Profesor',
        situacionRevista: 'Titular',
        fechaIni: '2026-03-01',
        fechaFin: null,
        titularId: null,
        titular: null,
        bloquesHorarios: [
          { id: 10, cursadaId: 42, cursada: null, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' },
          { id: 12, cursadaId: 43, cursada: null, dia: 'Jueves', horaIni: '08:00', horaFin: '09:00' },
          { id: 13, cursadaId: 42, cursada: null, dia: 'Viernes', horaIni: '08:00', horaFin: '09:00' },
        ],
        cursos: [],
      },
      {
        id: 2,
        personalId: 7,
        personal,
        tipoCargo: 'Directivo',
        situacionRevista: 'Provisional',
        fechaIni: '2026-03-01',
        fechaFin: '2026-12-31',
        titularId: null,
        titular: null,
        bloquesHorarios: [{ id: 11, cursadaId: null, cursada: null, dia: 'Martes', horaIni: '13:00', horaFin: '17:00' }],
        cursos: [],
      },
    ];

    act(() => result.current.abrirModalEdicion(personal, asignaciones));
    expect(result.current.modoEdicion).toBe(true);
    // Una designación con varias cursadas las conserva todas, sin repetir.
    expect(result.current.form.horarios[0].cursadaIds).toEqual([42, 43]);

    act(() => result.current.handleToggleCursadaHorario(0, 43));
    expect(result.current.form.horarios[0].cursadaIds).toEqual([42]);
    expect(result.current.form.horarios[1].bloquesLibres[0]).toEqual({
      dias: ['Martes'],
      horaIni: '13:00',
      horaFin: '17:00',
    });
  });
});
