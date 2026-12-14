import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import CursadasCurso from './CursadasCurso';
import { renderConAuth } from '../test/helpers';
import { CicloLectivoProvider } from '../context/CicloLectivoContext';

const anio = new Date().getFullYear();
const respuestas: Record<string, unknown> = {
  '/cursos': [{ id: 10, nivel: 1, nombre: 'A', turno: 'Maniana', activo: true, orientacionId: null, orientacion: null }],
  '/cursadas': [{ id: 7, cursoId: 10, cicloLectivoId: 1, materiaId: 3, aulaId: 4, tipo: 'Curricular', cantidadClases: 0 }],
  '/materias': [{ id: 3, nombre: 'Historia', nivel: 1, activo: true }],
  '/aulas': [{ id: 4, nombre: 'Aula 1', habilitada: true }],
  '/ciclos-lectivos': [{ id: 1, fechaIni: `${anio}-03-01`, fechaFin: `${anio}-12-15`, actual: true }],
  '/bloques-horarios': [
    { id: 21, cursadaId: 7, dia: 'Lunes', horaIni: '08:00', horaFin: '09:00' },
    { id: 22, cursadaId: 7, dia: 'Martes', horaIni: '08:00', horaFin: '09:00' },
  ],
};

describe('CursadasCurso', () => {
  afterEach(() => vi.restoreAllMocks());

  it('al guardar borra los bloques quitados recién después de actualizar los demás', async () => {
    const escrituras: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
        const ruta = String(input).replace(/^.*\/api/, '');
        if (init?.method && init.method !== 'GET') escrituras.push(`${init.method} ${ruta}`);
        return Promise.resolve(
          new Response(JSON.stringify(respuestas[ruta] ?? (init?.method && init.method !== 'GET' ? {} : [])), { headers: { 'Content-Type': 'application/json' } }),
        );
      }),
    );

    renderConAuth(
      <CicloLectivoProvider>
        <Routes>
          <Route path="/cursos/:id" element={<CursadasCurso />} />
        </Routes>
      </CicloLectivoProvider>,
      { roles: ['Administrador'], rutaInicial: '/cursos/10' },
    );

    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Editar' }).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar bloque horario' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Sí' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() =>
      expect(escrituras).toEqual(['PUT /cursadas/7', 'PUT /bloques-horarios/22', 'DELETE /bloques-horarios/21']),
    );
  });
});
