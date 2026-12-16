import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import GestionCiclosLectivos from './GestionCiclosLectivos';
import { renderConAuth } from '../test/helpers';

const ciclos = [
  { id: 1, fechaIni: '2025-03-01', fechaFin: '2025-12-15', actual: false },
  { id: 2, fechaIni: '2026-03-01', fechaFin: '2026-12-15', actual: true },
];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

function abrirAlta(existentes: unknown[], clonacion?: object) {
  const fetchMock = vi.fn().mockImplementation((_url: RequestInfo | URL, init?: RequestInit) =>
    Promise.resolve(
      init?.method === 'POST'
        ? json({ id: 3, fechaIni: '2027-03-01', fechaFin: '2027-12-15', actual: false, clonacion }, 201)
        : json(existentes),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  const mostrarToast = vi.fn();
  const mostrarError = vi.fn();
  renderConAuth(<GestionCiclosLectivos />, { roles: ['Administrador'], toast: { mostrarToast, mostrarError } });
  return { fetchMock, mostrarToast, mostrarError };
}

const completarFechas = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /Nuevo Ciclo Lectivo/ }));
  fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: '2027-03-01' } });
  fireEvent.change(screen.getByLabelText('Fecha de fin'), { target: { value: '2027-12-15' } });
};

const cuerpoEnviado = (fetchMock: ReturnType<typeof vi.fn>) =>
  JSON.parse(String(fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')![1].body));

describe('GestionCiclosLectivos: alta copiando cursadas', () => {
  afterEach(() => vi.restoreAllMocks());

  it('preselecciona el ciclo anterior, lo envía e informa las cantidades', async () => {
    const { fetchMock, mostrarToast } = abrirAlta(ciclos, {
      cicloOrigenId: 2, cursadasCreadas: 19, horariosCreados: 19, omitidas: [],
    });
    await completarFechas();

    fireEvent.click(screen.getByRole('checkbox', { name: /cursadas del ciclo anterior/ }));
    expect(screen.getByRole('button', { name: 'Ciclo lectivo de origen' })).toHaveTextContent('2026');
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Ciclo Lectivo' }));

    await waitFor(() =>
      expect(mostrarToast).toHaveBeenCalledWith(expect.stringContaining('Cursadas copiadas: 19; horarios: 19')),
    );
    expect(cuerpoEnviado(fetchMock)).toMatchObject({ copiarCursadasAnteriores: true, cicloOrigenId: 2 });
  });

  it('avisa cuáles no se copiaron', async () => {
    const { mostrarError } = abrirAlta(ciclos, {
      cicloOrigenId: 2, cursadasCreadas: 1, horariosCreados: 1,
      omitidas: [{ curso: '1° A', materia: 'Historia', motivo: 'La materia está dada de baja' }],
    });
    await completarFechas();

    fireEvent.click(screen.getByRole('checkbox', { name: /cursadas del ciclo anterior/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Ciclo Lectivo' }));

    await waitFor(() => expect(mostrarError).toHaveBeenCalledWith(expect.stringContaining('Historia de 1° A')));
  });

  it('sin marcar la casilla envía el alta de siempre', async () => {
    const { fetchMock } = abrirAlta(ciclos);
    await completarFechas();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar Ciclo Lectivo' }));

    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true));
    expect(cuerpoEnviado(fetchMock)).toEqual({ fechaIni: '2027-03-01', fechaFin: '2027-12-15', actual: false });
  });

  it('sin ciclos anteriores deshabilita la opción y lo explica', async () => {
    abrirAlta([]);
    await completarFechas();

    expect(screen.getByRole('checkbox', { name: /cursadas del ciclo anterior/ })).toBeDisabled();
    expect(screen.getByText(/no hay ningún ciclo lectivo anterior/)).toBeInTheDocument();
  });
});
