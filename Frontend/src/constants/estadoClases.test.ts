import { describe, expect, it } from 'vitest';
import { estadoClase } from './estadoClases';

describe('estadoClase', () => {
  it('devuelve la clase esperada para estados conocidos', () => {
    expect(estadoClase('Regular')).toBe('bg-secondary-container text-on-secondary-container');
    expect(estadoClase('Aprobada')).toBe('bg-primary text-background');
    expect(estadoClase('Desertor')).toBe('bg-error-container text-error');
    expect(estadoClase('Asistencia Completa')).toBe('bg-primary text-background');
    expect(estadoClase('Media Falta')).toBe('bg-error-container text-error');
  });

  it('usa la clase de fallback para estados desconocidos', () => {
    expect(estadoClase('PendienteDesconocido')).toBe('bg-surface-container text-on-surface-variant');
  });
});
