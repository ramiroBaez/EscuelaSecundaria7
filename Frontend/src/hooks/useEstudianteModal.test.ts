import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChangeEvent } from 'react';
import type { Estudiante } from '../types/Estudiante';
import { useEstudianteModal } from './useEstudianteModal';

const ev = (name: string, value: string) =>
  ({ target: { name, value } }) as ChangeEvent<HTMLInputElement>;

function completarEstudianteValido(hook: ReturnType<typeof useEstudianteModal>) {
  hook.handleChange(ev('apellido', 'Gómez'));
  hook.handleChange(ev('nombre', 'Martina'));
  hook.handleChange(ev('dni', '46123456'));
  hook.handleChange(ev('cuil', '27461234569'));
  hook.handleChange(ev('email', 'martina@ees7.edu.ar'));
  hook.handleChange(ev('telefono', '1144445555'));
  hook.handleChange(ev('fechaNacimiento', '2010-05-10'));
  hook.handleChange(ev('folio', '15'));
  hook.handleChange(ev('libro', '2'));
  hook.handleChange(ev('nacionalidad', 'Argentina'));
  hook.handleChange(ev('calle', 'Belgrano'));
  hook.handleChange(ev('numero', '450'));
  hook.handleContactoChange(0, 'nombre', 'Carlos');
  hook.handleContactoChange(0, 'apellido', 'Gómez');
  hook.handleContactoChange(0, 'dni', '26123456');
  hook.handleContactoChange(0, 'cuil', '20261234561');
  hook.handleContactoChange(0, 'email', 'carlos@mail.com');
  hook.handleContactoChange(0, 'telefono', '1166667777');
}

describe('useEstudianteModal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('formatea CUIL automáticamente y valida duplicados contra estudiantes existentes', () => {
    const { result } = renderHook(() => useEstudianteModal());
    const existentes = [
      { id: 1, dni: 46123456, cuil: '27-46123456-9', folio: 15, libro: 2 } as Estudiante,
    ];

    act(() => result.current.abrirModalNuevo());
    act(() => completarEstudianteValido(result.current));
    expect(result.current.form.cuil).toBe('27-46123456-9');

    let ok = true;
    act(() => { ok = result.current.validarForm(existentes); });
    expect(ok).toBe(false);
    expect(result.current.errores.dni).toBe('Ya existe un estudiante con este DNI');
    expect(result.current.errores.cuil).toBe('Ya existe un estudiante con este CUIL');
    expect(result.current.errores.folio).toBe('Ya existe un estudiante con esta combinación de folio y libro');
  });

  it('rechaza contacto con el mismo DNI/CUIL del estudiante o duplicado entre contactos', () => {
    const { result } = renderHook(() => useEstudianteModal());

    act(() => result.current.abrirModalNuevo());
    act(() => {
      completarEstudianteValido(result.current);
      // Contacto 0 copia el DNI y CUIL del estudiante
      result.current.handleContactoChange(0, 'dni', '46123456');
      result.current.handleContactoChange(0, 'cuil', '27461234569');
    });

    let ok = true;
    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(false);
    expect(result.current.erroresContactos[0].dni).toBe('El DNI del contacto no puede ser igual al del estudiante');
    expect(result.current.erroresContactos[0].cuil).toBe('El CUIL del contacto no puede ser igual al del estudiante');

    // Contacto 0 y 1 con datos iguales entre sí
    act(() => {
      result.current.handleContactoChange(0, 'dni', '26123456');
      result.current.handleContactoChange(0, 'cuil', '20261234561');
      result.current.agregarContacto();
    });
    act(() => {
      result.current.handleContactoChange(1, 'nombre', 'Marta');
      result.current.handleContactoChange(1, 'apellido', 'Díaz');
      result.current.handleContactoChange(1, 'dni', '26123456');
      result.current.handleContactoChange(1, 'cuil', '20261234561');
      result.current.handleContactoChange(1, 'email', 'marta@mail.com');
      result.current.handleContactoChange(1, 'telefono', '1188889999');
    });

    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(false);
    expect(result.current.erroresContactos[0].dni).toBe(
      'Los DNIs de los contactos de emergencia deben ser distintos entre sí',
    );
    expect(result.current.erroresContactos[1].cuil).toBe(
      'Los CUILs de los contactos de emergencia deben ser distintos entre sí',
    );

    act(() => result.current.eliminarContacto(1));
    act(() => { ok = result.current.validarForm([]); });
    expect(ok).toBe(true);
  });
});
