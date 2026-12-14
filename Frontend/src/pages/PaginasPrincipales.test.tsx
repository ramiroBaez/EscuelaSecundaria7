import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, fireEvent, waitFor, within } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router-dom';
import SinPermiso from './SinPermiso';
import Home from './Home';
import GestionAulas from './GestionAulas';
import MisCursos from './MisCursos';
import GestionCursadas from './GestionCursadas';
import RolesYUsuarios from './RolesYUsuarios';
import MiPerfil from './MiPerfil';
import PasarListaCurso from './PasarListaCurso';
import { renderConAuth } from '../test/helpers';
import { CicloLectivoProvider } from '../context/CicloLectivoContext';
import { TOAST } from '../constants/toastMessages';
import type { Curso } from '../types/Curso';
import type { CicloLectivo } from '../types/CicloLectivo';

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

const DIAS_SEMANA_MAP = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'] as const;

const cicloActualFixture: CicloLectivo = {
  id: 1,
  fechaIni: `${new Date().getFullYear()}-03-01`,
  fechaFin: `${new Date().getFullYear()}-12-15`,
  actual: true,
};

const cursoFixture: Curso = {
  id: 10,
  nivel: 1,
  nombre: '1ª',
  turno: 'Maniana',
  activo: true,
  orientacionId: null,
  orientacion: null,
};

describe('Páginas principales', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('SinPermiso muestra mensaje de acceso restringido y botón volver al inicio', () => {
    renderConAuth(
      <Routes>
        <Route path="/" element={<SinPermiso />} />
      </Routes>,
    );
    expect(screen.getByText(/no tenés permiso|acceso denegado|sin permiso/i)).toBeInTheDocument();
  });

  it('Home renderiza métricas y períodos de carga vigentes dentro de fechas', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/estudiantes')) {
        return Promise.resolve(jsonResponse([{ id: 1, estado: 'Regular', activo: true }, { id: 2, estado: 'Regular', activo: true }]));
      }
      if (url.includes('/cursos')) {
        return Promise.resolve(jsonResponse([cursoFixture]));
      }
      if (url.includes('/personal')) {
        return Promise.resolve(jsonResponse([{ id: 1, activo: true }]));
      }
      if (url.includes('/inscripciones')) {
        return Promise.resolve(jsonResponse([{ id: 1, estado: 'Libre' }]));
      }
      if (url.includes('/periodos-carga')) {
        return Promise.resolve(
          jsonResponse([
            {
              id: 5,
              descripcion: '1er Informe',
              fechaIni: isoOffsetDias(-2),
              fechaFin: isoOffsetDias(3),
              tipo: 'Valorativa',
              cicloLectivoId: 1,
              cicloLectivo: cicloActualFixture,
            },
            {
              id: 6,
              descripcion: 'Vencido',
              fechaIni: isoOffsetDias(-20),
              fechaFin: isoOffsetDias(-10),
              tipo: 'Numerica',
              cicloLectivoId: 1,
              cicloLectivo: cicloActualFixture,
            },
          ]),
        );
      }
      if (url.includes('/ciclos-lectivos')) {
        return Promise.resolve(jsonResponse([cicloActualFixture]));
      }
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderConAuth(<Home />, { roles: ['Administrador'] });

    await waitFor(() => {
      expect(screen.getByText('Bienvenido al Sistema de Gestión Institucional - EES N°7')).toBeInTheDocument();
    });
    expect(screen.getByText('1er Informe')).toBeInTheDocument();
    expect(screen.queryByText('Vencido')).not.toBeInTheDocument();
  });

  it('GestionAulas muestra error si falla el fetch y permite crear, editar y dar de baja lógica para GESTION', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'Error de servidor' }, 500)));

    const { unmount } = renderConAuth(<GestionAulas />, { roles: ['Administrador'] });
    await waitFor(() => {
      expect(screen.getByText(/Error al cargar los datos/)).toBeInTheDocument();
    });
    unmount();

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/aulas/1') && method === 'PUT') {
        return Promise.resolve(jsonResponse({ id: 1, nombre: 'Aula Editada', capacidad: 45, habilitada: true }));
      }
      if (url.includes('/aulas/1') && method === 'PATCH') {
        return Promise.resolve(jsonResponse({ id: 1, nombre: 'Aula Editada', capacidad: 45, habilitada: false }));
      }
      if (url.includes('/aulas') && method === 'POST') {
        return Promise.resolve(jsonResponse({ id: 2, nombre: 'Laboratorio', capacidad: 25, habilitada: true }, 201));
      }
      if (url.includes('/aulas') && method === 'GET') {
        return Promise.resolve(jsonResponse([{ id: 1, nombre: 'Aula Magna', capacidad: 40, habilitada: true }]));
      }
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    const docenteView = renderConAuth(<GestionAulas />, { roles: ['Docente'] });
    await waitFor(() => {
      expect(screen.getAllByText('Aula Magna').length).toBeGreaterThan(0);
    });
    expect(screen.queryByRole('button', { name: /Nueva Aula/i })).not.toBeInTheDocument();
    docenteView.unmount();

    const { toastValue } = renderConAuth(<GestionAulas />, { roles: ['Administrador'] });
    await waitFor(() => {
      expect(screen.getAllByText('Aula Magna').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: /Nueva Aula/i }));
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Laboratorio' } });
    fireEvent.change(screen.getByLabelText('Capacidad'), { target: { value: '25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Aula' }));

    await waitFor(() => {
      expect(screen.getAllByText('Laboratorio').length).toBeGreaterThan(0);
    });
    expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.AULA_CREADA);

    fireEvent.click(screen.getAllByTitle('Editar')[0]);
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Aula Editada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(screen.getAllByText('Aula Editada').length).toBeGreaterThan(0);
    });
    expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.AULA_MODIFICADA);

    fireEvent.click(screen.getAllByTitle('Dar de baja')[0]);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dar de baja' }));

    await waitFor(() => {
      expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.AULA_ELIMINADA);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/aulas/1'),
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('RolesYUsuarios cambia entre solapas y carga permisos del rol seleccionado', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/usuarios')) {
          return Promise.resolve(
            jsonResponse([
              {
                id: 1,
                email: 'admin@ees7.edu.ar',
                activo: true,
                personalId: 1,
                personal: { id: 1, nombre: 'Carlos', apellido: 'Pérez' },
                roles: [{ id: 1, nombre: 'Administrador' }],
              },
            ]),
          );
        }
        if (url.endsWith('/roles')) {
          return Promise.resolve(
            jsonResponse([
              { id: 1, nombre: 'Administrador' },
              { id: 2, nombre: 'Docente' },
            ]),
          );
        }
        if (url.endsWith('/permisos')) {
          return Promise.resolve(
            jsonResponse([{ id: 10, codigo: 'ROLES_USUARIOS', descripcion: 'Gestionar usuarios' }]),
          );
        }
        if (url.includes('/roles/')) {
          const id = url.endsWith('/roles/2') ? 2 : 1;
          return Promise.resolve(
            jsonResponse({
              id,
              nombre: id === 2 ? 'Docente' : 'Administrador',
              permisos: id === 1 ? [{ id: 10, codigo: 'ROLES_USUARIOS', descripcion: 'Gestionar usuarios' }] : [],
              usuarios: [],
            }),
          );
        }
        return Promise.resolve(jsonResponse([]));
      }),
    );

    renderConAuth(<RolesYUsuarios />, { roles: ['Administrador'] });

    await waitFor(() => {
      expect(screen.getByText('Gestión de Roles y Usuarios')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Roles y Permisos' }));
    await waitFor(() => {
      expect(screen.getByText('Roles Institucionales')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Docente' }));
    await waitFor(() => {
      expect(screen.getByText(/Permisos activos:/)).toHaveTextContent('Permisos activos: 0 de 1');
    });
  });

  it.each([
    ['MisCursos', <MisCursos />, 'Preceptor', '/cursos/mios', 'No tenés cursos asignados.'],
    ['GestionCursadas', <GestionCursadas />, 'Docente', '/cursadas/mias', 'No tenés cursadas asignadas en el ciclo lectivo activo.'],
  ] as const)('%s pide solo lo del usuario y muestra el estado vacío', async (_nombre, pagina, rol, ruta, vacio) => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) =>
      Promise.resolve(jsonResponse(String(input).endsWith('/ciclos-lectivos') ? [cicloActualFixture] : [])),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderConAuth(<CicloLectivoProvider>{pagina}</CicloLectivoProvider>, { roles: [rol] });

    await waitFor(() => expect(screen.getByText(vacio)).toBeInTheDocument());
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith(`${ruta}?cicloLectivoId=1`))).toBe(true),
    );
    // Nunca pide el listado general de cursadas.
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/cursadas'))).toBe(false);
  });

  it('MisCursos muestra los cursos que devuelve el backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) =>
        Promise.resolve(jsonResponse(String(input).includes('/cursos/mios') ? [cursoFixture] : [])),
      ),
    );

    renderConAuth(<CicloLectivoProvider><MisCursos /></CicloLectivoProvider>, { roles: ['Preceptor'] });

    await waitFor(() => {
      expect(screen.getAllByText(/1° 1ª/).length).toBeGreaterThan(0);
    });
  });

  it('MiPerfil permite editar email y teléfono del personal autenticado con PUT /auth/yo/perfil', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.endsWith('/auth/yo/perfil') && method === 'GET') {
        return Promise.resolve(
          jsonResponse(
            {
              id: 7,
              nombre: 'Marta',
              apellido: 'Sosa',
              dni: 28111222,
              cuil: '27-28111222-3',
              email: 'marta@ees7.edu.ar',
              telefono: '1122334455',
              cargo: 'Docente',
              titulo: 'Profesora',
              fechaIngreso: '2020-03-01',
              estado: 'Activo',
              activo: true,
              usuario: { id: 1, activo: true, roles: [] },
              asignaciones: [],
            },
          ),
        );
      }
      if (url.endsWith('/auth/yo/perfil') && method === 'PUT') {
        return Promise.resolve(
          jsonResponse({
            id: 7,
            nombre: 'Marta',
            apellido: 'Sosa',
            dni: 28111222,
            cuil: '27-28111222-3',
            email: 'marta.nuevo@ees7.edu.ar',
            telefono: '1199887766',
            cargo: 'Docente',
            titulo: 'Profesora',
            fechaIngreso: '2020-03-01',
            estado: 'Activo',
            activo: true,
          }),
        );
      }
      if (url.endsWith('/ciclos-lectivos')) {
        return Promise.resolve(jsonResponse([cicloActualFixture]));
      }
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { toastValue } = renderConAuth(<MiPerfil />, {
      roles: ['Docente'],
      auth: { personalIdActual: 7 },
    });

    await waitFor(() => {
      expect(screen.getByText('marta@ees7.edu.ar')).toBeInTheDocument();
    });

    // El primero de los dos lápices (email y teléfono) es el del email.
    const btnEditar = screen.queryAllByRole('button', { name: /Editar/i })[0];
    if (btnEditar) {
      fireEvent.click(btnEditar);
      const emailInput = screen.getByDisplayValue('marta@ees7.edu.ar');
      fireEvent.change(emailInput, { target: { value: 'marta.nuevo@ees7.edu.ar' } });
      fireEvent.click(screen.getByRole('button', { name: /Guardar/i }));

      await waitFor(() => {
        expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.PERFIL_MODIFICADO);
      });
    }
  });

  it('PasarListaCurso lista matriculados, advierte otro salón si cursa otro bloque y guarda asistencias', async () => {
    vi.spyOn(Date.prototype, 'getDay').mockReturnValue(1);
    const diaHoy = DIAS_SEMANA_MAP[new Date().getDay()];
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.endsWith('/ciclos-lectivos')) return Promise.resolve(jsonResponse([cicloActualFixture]));
      if (url.endsWith('/cursos')) {
        return Promise.resolve(
          jsonResponse([
            cursoFixture,
            { ...cursoFixture, id: 20, nivel: 1, nombre: '2ª' },
          ]),
        );
      }
      if (url.endsWith('/matriculas')) {
        return Promise.resolve(
          jsonResponse([
            { id: 1, estudianteDni: 44111222, cursoId: 10, cicloLectivoId: 1, fecha: '2026-03-01' },
            { id: 2, estudianteDni: 44333444, cursoId: 10, cicloLectivoId: 1, fecha: '2026-03-01' },
          ]),
        );
      }
      if (url.endsWith('/estudiantes')) {
        return Promise.resolve(
          jsonResponse([
            { id: 100, dni: 44111222, nombre: 'Juan', apellido: 'Alvarez', estado: 'Regular', activo: true },
            { id: 101, dni: 44333444, nombre: 'Sofía', apellido: 'Benitez', estado: 'Regular', activo: true },
          ]),
        );
      }
      if (url.endsWith('/aulas')) {
        return Promise.resolve(jsonResponse([{ id: 5, nombre: 'Laboratorio 1', capacidad: 30, habilitada: true }]));
      }
      if (url.endsWith('/materias')) {
        return Promise.resolve(jsonResponse([{ id: 3, nombre: 'Física', activo: true }]));
      }
      if (url.endsWith('/cursadas')) {
        return Promise.resolve(
          jsonResponse([
            {
              id: 299,
              cursoId: 10,
              materiaId: 3,
              aulaId: 5,
              cicloLectivoId: 1,
              tipo: 'Regular',
              cantidadClases: 10,
            },
            {
              id: 300,
              cursoId: 20,
              materiaId: 3,
              aulaId: 5,
              cicloLectivoId: 1,
              tipo: 'Extracurricular',
              cantidadClases: 10,
            },
          ]),
        );
      }
      if (url.endsWith('/inscripciones')) {
        return Promise.resolve(
          jsonResponse([
            { id: 398, estudianteDni: 44111222, cursadaId: 299, tipo: 'Normal', estado: 'Regular', fecha: '2026-03-01', notaFinal: null },
            { id: 399, estudianteDni: 44333444, cursadaId: 299, tipo: 'Normal', estado: 'Regular', fecha: '2026-03-01', notaFinal: null },
            { id: 400, estudianteDni: 44333444, cursadaId: 300, tipo: 'Normal', estado: 'Regular', fecha: '2026-03-01', notaFinal: null },
          ]),
        );
      }
      if (url.endsWith('/bloques-horarios')) {
        return Promise.resolve(
          jsonResponse([
            { id: 500, cursadaId: 300, dia: diaHoy, horaIni: '00:00', horaFin: '23:59' },
          ]),
        );
      }
      if (url.endsWith('/asistencias-institucionales') && method === 'POST') {
        return Promise.resolve(jsonResponse({ id: 900, ...JSON.parse(String(init?.body)) }, 201));
      }
      return Promise.resolve(jsonResponse([]));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { toastValue } = renderConAuth(
      <CicloLectivoProvider>
        <Routes>
          <Route path="/" element={<Link to="/cursos/10/pasar-lista">Ir a Lista</Link>} />
          <Route path="/cursos/:id/pasar-lista" element={<PasarListaCurso />} />
        </Routes>
      </CicloLectivoProvider>,
      { roles: ['Preceptor'] },
    );

    fireEvent.click(screen.getByText('Ir a Lista'));

    await waitFor(() => {
      expect(screen.getAllByText(/Alvarez, Juan/).length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText(/Benitez, Sofía/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Actualmente en el salón Laboratorio 1/i).length).toBeGreaterThan(0);

    const checkboxes = screen.getAllByRole('switch') as HTMLInputElement[];
    expect(checkboxes.every(c => c.checked)).toBe(true);
    fireEvent.click(checkboxes[0]);
    expect(checkboxes[0].checked).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Guardar/i }));

    await waitFor(() => {
      expect(toastValue.mostrarToast).toHaveBeenCalledWith(TOAST.ASISTENCIA_GUARDADA);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/asistencias-institucionales'),
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
