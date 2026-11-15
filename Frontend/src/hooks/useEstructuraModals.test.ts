import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useAulaModal } from './useAulaModal';
import { useCicloLectivoModal } from './useCicloLectivoModal';
import { useCursoModal } from './useCursoModal';
import { useMateriaModal } from './useMateriaModal';
import { useOrientacionModal } from './useOrientacionModal';
import type { ChangeEvent } from 'react';

const ev = (name: string, value: string) =>
  ({ target: { name, value } }) as ChangeEvent<HTMLInputElement>;

describe('Hooks de modal de Estructura Institucional', () => {
  it('useAulaModal abre nuevo/edición, valida unicidad ignorando caso y limpia errores al editar campo', () => {
    const { result } = renderHook(() => useAulaModal());
    const existentes = [{ id: 1, nombre: 'Laboratorio', capacidad: 25, habilitada: true }];

    act(() => result.current.abrirModalNuevo());
    expect(result.current.modalAbierto).toBe(true);
    expect(result.current.modoEdicion).toBe(false);

    act(() => {
      result.current.handleChange(ev('nombre', ' laboratorio '));
      result.current.handleChange(ev('capacidad', '30'));
    });

    let ok = true;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.nombre).toBe('Ya existe un aula con este nombre');

    act(() => result.current.handleChange(ev('nombre', 'Taller')));
    expect(result.current.errores.nombre).toBeUndefined();

    // En modo edición permite conservar el propio nombre
    act(() => result.current.abrirModalEdicion(existentes[0]));
    expect(result.current.modoEdicion).toBe(true);
    expect(result.current.idEditando).toBe(1);
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(true);

    act(() => result.current.cerrarModal());
    expect(result.current.modalAbierto).toBe(false);
  });

  it('useMateriaModal detecta duplicado solo cuando coinciden nombre y nivel', () => {
    const { result } = renderHook(() => useMateriaModal());
    const existentes = [{ id: 1, nombre: 'Historia', nivel: 2 as const, activo: true }];

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('nombre', 'historia'));
      result.current.handleChange(ev('nivel', '2'));
    });
    let ok = true;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.nombre).toBe('Ya existe una materia con este nombre en este nivel');

    // En otro nivel es válida
    act(() => result.current.handleChange(ev('nivel', '3')));
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(true);
  });

  it('useOrientacionModal valida obligatoriedad y duplicados', () => {
    const { result } = renderHook(() => useOrientacionModal());
    const existentes = [{ id: 2, nombre: 'Naturales', activo: true }];

    act(() => result.current.abrirModalNuevo());
    act(() => result.current.handleChange(ev('nombre', 'NATURALES')));
    let ok = true;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.nombre).toBe('Ya existe una orientación con este nombre');

    act(() => result.current.abrirModalEdicion(existentes[0]));
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(true);
  });

  it('useCursoModal limpia orientacionId al bajar a ciclo básico (1..3) y detecta duplicado nivel+división', () => {
    const { result } = renderHook(() => useCursoModal());
    const existentes = [
      { id: 5, nivel: 4 as const, nombre: 'A', turno: 'Maniana' as const, activo: true, orientacionId: 1, orientacion: null },
    ];

    act(() => result.current.abrirModalEdicion(existentes[0]));
    expect(result.current.form.orientacionId).toBe('1');

    // Bajar nivel a 2 limpia orientacionId automáticamente
    act(() => result.current.handleChange(ev('nivel', '2')));
    expect(result.current.form.orientacionId).toBe('');

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('nivel', '4'));
      result.current.handleChange(ev('nombre', 'A'));
      result.current.handleChange(ev('turno', 'Tarde'));
      result.current.handleChange(ev('orientacionId', '1'));
    });

    let ok = true;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.nombre).toBe('Ya existe un curso con este nivel y división');
  });

  it('useCicloLectivoModal rechaza superposición de fechas con otro ciclo lectivo', () => {
    const { result } = renderHook(() => useCicloLectivoModal());
    const existentes = [{ id: 1, fechaIni: '2026-03-01', fechaFin: '2026-12-15', actual: true }];

    act(() => result.current.abrirModalNuevo());
    act(() => {
      result.current.handleChange(ev('fechaIni', '2026-06-01'));
      result.current.handleChange(ev('fechaFin', '2027-02-01'));
    });

    let ok = true;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.fechaIni).toBe('Se superpone con otro ciclo lectivo existente');

    act(() => {
      result.current.handleChange(ev('fechaIni', '2027-03-01'));
      result.current.handleChange(ev('fechaFin', '2027-12-15'));
    });
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(true);
  });
});
