import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChangeEvent } from 'react';
import { useCursadaModal } from './useCursadaModal';
import { useInscripcionMesaModal } from './useInscripcionMesaModal';
import { useMesaExamenModal } from './useMesaExamenModal';
import { usePeriodoCargaModal } from './usePeriodoCargaModal';
import { useUsuarioModal } from './useUsuarioModal';
import type { InscripcionMesa } from '../types/InscripcionMesa';
import type { MesasDeExamen } from '../types/MesasDeExamen';
import type { PeriodoCarga } from '../types/PeriodoCarga';
import type { Personal } from '../types/Personal';
import type { Usuario } from '../types/Usuario';

const ev = (name: string, value: string) =>
  ({ target: { name, value } }) as ChangeEvent<HTMLInputElement>;

describe('Hooks de modal Académicos y de Usuarios', () => {
  it('useCursadaModal gestiona bloques dinámicos y rechaza superposición en el mismo día', () => {
    const { result } = renderHook(() => useCursadaModal());

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('materiaId', '1'));
      result.current.handleChange(ev('aulaId', '2'));
      result.current.handleChange(ev('tipo', 'Curricular'));
      result.current.handleBloqueChange(0, 'dia', 'Lunes');
      result.current.handleBloqueChange(0, 'horaIni', '08:00');
      result.current.handleBloqueChange(0, 'horaFin', '10:00');
      result.current.agregarBloque();
    });
    act(() => {
      result.current.handleBloqueChange(1, 'dia', 'Lunes');
      result.current.handleBloqueChange(1, 'horaIni', '09:30');
      result.current.handleBloqueChange(1, 'horaFin', '11:00');
    });

    let ok = true;
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(false);
    expect(result.current.erroresBloques[0].horaIni).toBe('Se superpone con otro bloque horario del mismo día');

    // Al eliminar el bloque superpuesto, pasa
    act(() => result.current.eliminarBloque(1));
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(true);

    // Si se queda sin bloques, exige al menos uno
    act(() => result.current.eliminarBloque(0));
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(false);
    expect(result.current.errorSinBloques).toBe('La cursada debe tener al menos un bloque horario asociado');
  });

  it('usePeriodoCargaModal permite superposición de distinto tipo y rechaza mismo tipo', () => {
    const { result } = renderHook(() => usePeriodoCargaModal());
    const existentes = [
      {
        id: 1,
        descripcion: '1er Bim',
        tipo: 'Numerica' as const,
        fechaIni: '2026-04-01',
        fechaFin: '2026-05-31',
        cicloLectivoId: 3,
      } as unknown as PeriodoCarga,
    ];

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('descripcion', 'Intensificación'));
      result.current.handleChange(ev('tipo', 'Intensificacion'));
      result.current.handleChange(ev('fechaIni', '2026-05-15'));
      result.current.handleChange(ev('fechaFin', '2026-06-30'));
    });

    let ok = false;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(true);

    act(() => {
      result.current.handleChange(ev('tipo', 'Numerica'));
    });
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.fechaIni).toBe('Se superpone con otro período de carga del mismo tipo');
  });

  it('useMesaExamenModal valida cupo >= inscriptos en edición y no superposición del docente', () => {
    const { result } = renderHook(() => useMesaExamenModal());
    const mesasExistentes = [
      { id: 5, personalId: 3, fecha: '2026-07-10', hora: '09:00' },
    ];

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('fecha', '2026-07-10'));
      result.current.handleChange(ev('hora', '09:00'));
      result.current.handleChange(ev('cupo', '10'));
      result.current.handleChange(ev('cursoId', '1'));
      result.current.handleChange(ev('materiaId', '2'));
      result.current.handleChange(ev('personalId', '3'));
    });

    let ok = true;
    act(() => {
      ok = result.current.validarForm(() => true, undefined, { mesasExistentes });
    });
    expect(ok).toBe(false);
    expect(result.current.errores.personalId).toBe('El docente ya tiene otra mesa de examen en esa fecha y hora');

    act(() => {
      result.current.handleChange(ev('hora', '11:00'));
    });
    act(() => {
      ok = result.current.validarForm(() => true, undefined, { mesasExistentes });
    });
    expect(ok).toBe(true);

    act(() => {
      result.current.abrirModalEdicion({
        id: 5,
        fecha: '2026-07-10',
        hora: '09:00',
        cupo: 10,
        cicloLectivoId: 3,
        materiaId: 2,
        personalId: 3,
      } as unknown as MesasDeExamen);
    });
    act(() => {
      result.current.handleChange(ev('cupo', '4'));
    });
    act(() => {
      ok = result.current.validarForm(() => true, undefined, { inscriptosActuales: 6, mesasExistentes });
    });
    expect(ok).toBe(false);
    expect(result.current.errores.cupo).toBe('El cupo no puede ser menor a la cantidad de inscriptos (6)');

    act(() => {
      result.current.handleChange(ev('cupo', '6'));
    });
    act(() => {
      ok = result.current.validarForm(() => true, undefined, { inscriptosActuales: 6, mesasExistentes });
    });
    expect(ok).toBe(true);
  });

  it('useMesaExamenModal valida disponibilidad de cargo Profesor con el callback recibido', () => {
    const { result } = renderHook(() => useMesaExamenModal());

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('materiaId', '1'));
      result.current.handleChange(ev('personalId', '5'));
      result.current.handleChange(ev('fecha', '2026-12-10'));
      result.current.handleChange(ev('hora', '09:00'));
      result.current.handleChange(ev('cupo', '20'));
    });

    let ok = true;
    act(() => { ok = result.current.validarForm(() => false); });
    expect(ok).toBe(false);
    expect(result.current.errores.personalId).toBe('El docente elegido debe tener cargo de Profesor');

    act(() => { ok = result.current.validarForm(() => true); });
    expect(ok).toBe(true);
  });

  it('useInscripcionMesaModal valida estudiante en alta y nota en edición, más toggle de asistencia', () => {
    const { result } = renderHook(() => useInscripcionMesaModal());

    act(() => result.current.abrirModalNuevo());
    let ok = true;
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(false);
    expect(result.current.errores.estudianteDni).toBe('Seleccioná un egresado');

    act(() => result.current.handleChange(ev('estudianteDni', '44123456')));
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(true);

    act(() =>
      result.current.abrirModalEdicion({
        id: 1,
        mesasDeExamenId: 2,
        estudianteDni: 44123456,
        nota: null,
        asistio: false,
      } as unknown as InscripcionMesa),
    );
    act(() => result.current.handleToggleAsistio());
    expect(result.current.form.asistio).toBe(true);

    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(false);
    expect(result.current.errores.nota).toBe('La nota es obligatoria si asistió');

    act(() => result.current.handleChange(ev('nota', '8')));
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(true);
  });

  it('useUsuarioModal exige contraseña de al menos 8 caracteres al editar', () => {
    const { result } = renderHook(() => useUsuarioModal());

    act(() =>
      result.current.abrirModalEdicion(
        { id: 9, email: 'a@ees7.edu.ar', activo: true, personalId: 1, roles: [{ id: 1, nombre: 'Docente' }] } as unknown as Usuario,
        { id: 1, apellido: 'Díaz', nombre: 'Ana' } as Personal,
      ),
    );
    expect(result.current.usuarioEditando).toBe(9);

    act(() => result.current.handleChange(ev('contrasenia', 'corta')));
    let ok = true;
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(false);
    expect(result.current.errores.contrasenia).toBe('La contraseña debe tener al menos 8 caracteres');

    act(() => result.current.handleChange(ev('contrasenia', 'NuevaClave2026')));
    act(() => { ok = result.current.validarForm(); });
    expect(ok).toBe(true);
  });
});
