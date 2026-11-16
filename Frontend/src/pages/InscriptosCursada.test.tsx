import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router-dom';
import InscriptosCursada from './InscriptosCursada';
import { renderConAuth } from '../test/helpers';

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function isoOffsetDias(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

describe('InscriptosCursada', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra "Oyente: sin calificación" sin campos de nota para oyentes y bloquea la nota final con motivo', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/cursos')) {
        return Promise.resolve(jsonResponse([{ id: 10, nivel: 1, nombre: '1ª', turno: 'Maniana', activo: true, orientacionId: null, orientacion: null }]));
      }
      if (url.endsWith('/cursadas')) {
        return Promise.resolve(jsonResponse([{
          id: 1,
          cursoId: 10,
          materiaId: 3,
          aulaId: 5,
          cicloLectivoId: 1,
          tipo: 'Curricular',
          cantidadClases: 20,
          cicloLectivo: { id: 1, fechaIni: '2026-03-01', fechaFin: '2026-12-15', actual: true },
        }]));
      }
      if (url.endsWith('/materias')) {
        return Promise.resolve(jsonResponse([{ id: 3, nombre: 'Matemática', nivel: 1, activo: true }]));
      }
      if (url.endsWith('/estudiantes')) {
        return Promise.resolve(jsonResponse([
          { id: 100, dni: 44111222, nombre: 'Juan', apellido: 'Alvarez', estado: 'Regular', activo: true },
          { id: 101, dni: 44333444, nombre: 'Lucía', apellido: 'Bustos', estado: 'Regular', activo: true },
        ]));
      }
      if (url.endsWith('/inscripciones')) {
        return Promise.resolve(jsonResponse([
          { id: 1, estudianteDni: 44111222, cursadaId: 1, tipo: 'Normal', estado: 'Regular', fecha: '2026-03-01', notaFinal: null, cursadaIntensificacionId: null },
          { id: 2, estudianteDni: 44333444, cursadaId: 1, tipo: 'Oyente', estado: 'Regular', fecha: '2026-03-01', notaFinal: null, cursadaIntensificacionId: null },
        ]));
      }
      if (url.endsWith('/periodos-carga')) {
        return Promise.resolve(jsonResponse([{
          id: 5,
          descripcion: '1er Bimestre',
          fechaIni: isoOffsetDias(-2),
          fechaFin: isoOffsetDias(3),
          tipo: 'Numerica',
          cicloLectivoId: 1,
        }]));
      }
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderConAuth(
      <Routes>
        <Route path="/" element={<Link to="/cursadas/1/inscriptos">Ir</Link>} />
        <Route path="/cursadas/:cursadaId/inscriptos" element={<InscriptosCursada />} />
      </Routes>,
      {
        roles: ['Docente'],
        auth: { tienePermiso: () => true },
      },
    );

    fireEvent.click(screen.getByText('Ir'));

    await waitFor(() => {
      expect(screen.getAllByText(/Alvarez, Juan/).length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText(/Bustos, Lucía/).length).toBeGreaterThan(0);
    expect(screen.getByText('Oyente: sin calificación')).toBeInTheDocument();

    // Solo el alumno Normal tiene inputs de Nota / Inasistencias (desktop + mobile = 2 de cada uno).
    expect(screen.getAllByPlaceholderText('Nota')).toHaveLength(2);
    expect(screen.getAllByPlaceholderText('Inasist.')).toHaveLength(2);

    // Al abrir el detalle del Oyente (segunda fila de la tabla desktop), la nota final está deshabilitada con motivo.
    const botonesDetalle = screen.getAllByRole('button', { name: 'Cargar nota final' });
    fireEvent.click(botonesDetalle[1]);

    expect(screen.getByLabelText('Nota Final')).toBeDisabled();
    expect(screen.getByText(/oyentes no tienen calificaciones/i)).toBeInTheDocument();
  });
});
