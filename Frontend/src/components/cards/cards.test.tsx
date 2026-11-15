import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import PanelRoles from './PanelRoles';
import PanelPermisos from './PanelPermisos';
import PeriodosCarga from './periodosCarga';
import AlertasRegularidad from './alertasRegularidad';
import MetricaCard from './metricaCard';
import type { Permiso } from '../../types/Permiso';
import type { RolDetalle } from '../../types/Rol';
import type { PeriodoCarga } from '../../types/PeriodoCarga';
import { AuthContext } from '../../hooks/useAuth';
import { crearAuthFalso } from '../../test/helpers';

// "Gestionar períodos" y "Revisar" se muestran solo a quien puede entrar a esas pantallas.
const authAdministrador = crearAuthFalso(['Administrador']);

function MostrarUbicacion() {
  const loc = useLocation();
  return (
    <div data-testid="ubicacion">
      {loc.pathname}|{JSON.stringify(loc.state)}
    </div>
  );
}

describe('components/cards', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-10T12:00:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('PanelRoles resalta el rol seleccionado y dispara onSelectRol al hacer click', () => {
    const onSelectRol = vi.fn();
    render(
      <PanelRoles
        roles={[
          { id: 1, nombre: 'Administrador' },
          { id: 2, nombre: 'Docente' },
        ]}
        selectedRolId={1}
        onSelectRol={onSelectRol}
      />,
    );

    const btnAdmin = screen.getByRole('button', { name: 'Administrador' });
    const btnDocente = screen.getByRole('button', { name: 'Docente' });
    expect(btnAdmin.className).toContain('bg-secondary-container');
    expect(btnDocente.className).not.toContain('bg-secondary-container');

    fireEvent.click(btnDocente);
    expect(onSelectRol).toHaveBeenCalledWith(2);
  });

  it('PanelPermisos marca con check_circle solo los permisos activos del rol', () => {
    const permisos: Permiso[] = [
      { id: 1, codigo: 'ROLES_USUARIOS', descripcion: 'Gestionar usuarios' },
      { id: 2, codigo: 'ESTRUCTURA_INSTITUCIONAL', descripcion: 'Gestionar estructura' },
    ];
    const rol: RolDetalle = {
      id: 1,
      nombre: 'Preceptor',
      permisos: [permisos[1]],
      usuarios: [],
    };

    render(<PanelPermisos rol={rol} permisos={permisos} />);

    expect(screen.getByText('Preceptor')).toBeInTheDocument();
    expect(screen.getByTitle('No puede hacerlo')).toHaveTextContent('remove_circle');
    expect(screen.getByTitle('Puede hacerlo')).toHaveTextContent('check_circle');
    expect(screen.getByText(/Permisos activos:/)).toHaveTextContent('Permisos activos: 1 de 2');
  });

  it('PeriodosCarga muestra estado vacío, días restantes ("Hoy" o cantidad) y alterna expandido', () => {
    const { rerender } = render(
      <AuthContext.Provider value={authAdministrador}><MemoryRouter>
        <PeriodosCarga periodos={[]} />
      </MemoryRouter></AuthContext.Provider>,
    );

    expect(screen.getByText('No hay períodos de carga activos actualmente.')).toBeInTheDocument();

    const ciclo = { id: 1, fechaIni: '2026-03-01', fechaFin: '2026-12-15', actual: true };
    const periodos: PeriodoCarga[] = [
      {
        id: 1,
        descripcion: '1er Cuatrimestre',
        tipo: 'Numerica',
        fechaIni: '2026-06-01',
        fechaFin: '2026-06-10',
        cicloLectivoId: 1,
        cicloLectivo: ciclo,
      },
      {
        id: 2,
        descripcion: 'Cierre Anual',
        tipo: 'Intensificacion',
        fechaIni: '2026-06-01',
        fechaFin: '2026-06-15',
        cicloLectivoId: 1,
        cicloLectivo: ciclo,
      },
    ];

    rerender(
      <AuthContext.Provider value={authAdministrador}><MemoryRouter>
        <PeriodosCarga periodos={periodos} titulo="Mis Períodos" />
      </MemoryRouter></AuthContext.Provider>,
    );

    expect(screen.getByText('Mis Períodos')).toBeInTheDocument();
    expect(screen.getByText('1er Cuatrimestre')).toBeInTheDocument();
    expect(screen.getByText('Calificación Numérica')).toBeInTheDocument();
    expect(screen.getByText('Hoy')).toBeInTheDocument();
    expect(screen.getByText('Cierre Anual')).toBeInTheDocument();
    expect(screen.getByText('5 días')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gestionar períodos' })).toHaveAttribute(
      'href',
      '/seguimiento-evaluacion/periodos-carga',
    );

    const toggle = screen.getByRole('button');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('AlertasRegularidad formatea singular/plural/cero y navega con filtroEstado Libre', () => {
    const { rerender } = render(
      <AuthContext.Provider value={authAdministrador}><MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<AlertasRegularidad casosLibres={0} />} />
          <Route path="/trayectorias-estudiantiles/estudiantes" element={<MostrarUbicacion />} />
        </Routes>
      </MemoryRouter></AuthContext.Provider>,
    );

    expect(screen.getByText('Sin Casos')).toBeInTheDocument();

    rerender(
      <AuthContext.Provider value={authAdministrador}><MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<AlertasRegularidad casosLibres={1} />} />
          <Route path="/trayectorias-estudiantiles/estudiantes" element={<MostrarUbicacion />} />
        </Routes>
      </MemoryRouter></AuthContext.Provider>,
    );
    expect(screen.getByText('1 Caso')).toBeInTheDocument();

    rerender(
      <AuthContext.Provider value={authAdministrador}><MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<AlertasRegularidad casosLibres={3} />} />
          <Route path="/trayectorias-estudiantiles/estudiantes" element={<MostrarUbicacion />} />
        </Routes>
      </MemoryRouter></AuthContext.Provider>,
    );
    expect(screen.getByText('3 Casos')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Revisar' }));
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(
      '/trayectorias-estudiantiles/estudiantes|{"filtroEstado":"Libre"}',
    );
  });

  it('MetricaCard renderiza todas las métricas con icono, título y valor', () => {
    render(
      <MetricaCard
        metricas={[
          {
            id: 1,
            titulo: 'Estudiantes Activos',
            valor: 420,
            icono: 'school',
            claseFondo: 'bg-primary-container',
            claseTexto: 'text-on-primary-container',
          },
          {
            id: 2,
            titulo: 'Cursos',
            valor: '12',
            icono: 'class',
            claseFondo: 'bg-secondary-container',
            claseTexto: 'text-on-secondary-container',
          },
        ]}
      />,
    );

    expect(screen.getByText('Estudiantes Activos')).toBeInTheDocument();
    expect(screen.getByText('420')).toBeInTheDocument();
    expect(screen.getByText('Cursos')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
