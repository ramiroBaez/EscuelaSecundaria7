import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DetalleInscripcionModal from '../components/modals/DetalleInscripcionModal';
import {
  evaluarElegibilidadCursada,
  motivoSinNotaFinal,
  porcentajeAsistenciaInscripcion,
  type Inscripcion,
} from './Inscripcion';
import type { Cursada } from './Cursada';
import type { Estudiante } from './Estudiante';

describe('porcentajeAsistenciaInscripcion', () => {
  it('suma las inasistencias de todos los períodos (numéricas y valorativas)', () => {
    expect(porcentajeAsistenciaInscripcion(40, [{ inasistencias: 4 }], [{ inasistencias: 6 }])).toBe(75);
    expect(porcentajeAsistenciaInscripcion(40, [{ inasistencias: null }], [])).toBe(100);
    expect(porcentajeAsistenciaInscripcion(0, [{ inasistencias: 3 }], [])).toBeNull();
  });
});

describe('motivoSinNotaFinal', () => {
  const base = {
    tipo: 'Normal' as const,
    estado: 'Regular' as const,
    cantidadClases: 40,
    cargasNumericas: [{ calificacion: 8, inasistencias: 2 }],
    cargasValorativas: [],
    cargasIntensificacion: [],
  };

  it('está habilitada con asistencia suficiente y notas aprobadas', () => {
    expect(motivoSinNotaFinal(base)).toBeUndefined();
  });

  it('explica el motivo: oyente, sin cargas, asistencia, TED y numérica menor a 7', () => {
    expect(motivoSinNotaFinal({ ...base, tipo: 'Oyente' })).toContain('oyentes');
    expect(motivoSinNotaFinal({ ...base, cargasNumericas: [] })).toContain('No tiene calificaciones');
    expect(motivoSinNotaFinal({ ...base, cargasNumericas: [{ calificacion: 8, inasistencias: 20 }] })).toContain('asistencia');
    expect(
      motivoSinNotaFinal({ ...base, cargasNumericas: [], cargasValorativas: [{ calificacion: 'TED', inasistencias: 0 }] }),
    ).toContain('TED');
    expect(motivoSinNotaFinal({ ...base, cargasNumericas: [{ calificacion: 6, inasistencias: 0 }] })).toContain('menor a 7');
  });
});

describe('evaluarElegibilidadCursada', () => {
  const cursada = { id: 1, cursoId: 1, materiaId: 1, aulaId: 1, cicloLectivoId: 1 } as Cursada;
  const parametros = {
    estudianteDni: 100,
    cursada,
    cursadas: [cursada, { ...cursada, id: 2, materiaId: 2 }],
    bloques: [],
    aulas: [{ id: 1, capacidad: 2 }],
    cursos: [],
    cicloLectivoId: 1,
    promedioCargaHoraria: 0,
  } as unknown as Parameters<typeof evaluarElegibilidadCursada>[0];
  const inscripcion = (extra: Partial<Inscripcion>) =>
    ({ id: 1, estudianteDni: 200, cursadaId: 1, tipo: 'Normal', estado: 'Regular', cursadaIntensificacionId: null, ...extra }) as Inscripcion;

  it('el cupo cuenta solo las inscripciones vigentes (no oyentes, bajas ni aprobadas)', () => {
    const inscripciones = [
      inscripcion({ id: 1, tipo: 'Oyente' }),
      inscripcion({ id: 2, estado: 'Discontinuo' }),
      inscripcion({ id: 3, estado: 'Aprobada' }),
      inscripcion({ id: 4 }),
    ];
    expect(evaluarElegibilidadCursada({ ...parametros, inscripciones }).cupoAulaRestante).toBe(1);
  });

  it('un horario superpuesto bloquea la inscripción en vez de pasarla a oyente', () => {
    const bloques = [
      { id: 1, cursadaId: 1, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' },
      { id: 2, cursadaId: 2, dia: 'Lunes', horaIni: '08:30', horaFin: '09:30' },
    ];
    const resultado = evaluarElegibilidadCursada({
      ...parametros,
      bloques,
      inscripciones: [inscripcion({ estudianteDni: 100, cursadaId: 2 })],
    } as unknown as Parameters<typeof evaluarElegibilidadCursada>[0]);

    expect(resultado.motivo).toContain('horario superpuesto');
    expect(resultado.soloOyente).toBeUndefined();
  });
});

describe('DetalleInscripcionModal: nota final', () => {
  const estudiante = { apellido: 'Ramos', nombre: 'Carolina', dni: 43935217 } as Estudiante;

  it('queda deshabilitada y muestra el motivo, sin botón de guardar', () => {
    render(
      <DetalleInscripcionModal
        estudiante={estudiante}
        notaFinal=""
        motivoBloqueoNotaFinal="Los oyentes no tienen calificaciones"
        onClose={vi.fn()}
        onChangeNotaFinal={vi.fn()}
        onGuardarNotaFinal={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Nota Final')).toBeDisabled();
    expect(screen.getByText('Los oyentes no tienen calificaciones')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();
  });

  it('habilitada, permite guardar', () => {
    const onGuardar = vi.fn();
    render(
      <DetalleInscripcionModal
        estudiante={estudiante}
        notaFinal="8"
        onClose={vi.fn()}
        onChangeNotaFinal={vi.fn()}
        onGuardarNotaFinal={onGuardar}
      />,
    );

    expect(screen.getByLabelText('Nota Final')).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(onGuardar).toHaveBeenCalled();
  });
});
