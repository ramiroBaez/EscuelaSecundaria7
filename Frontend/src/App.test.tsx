import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

function respuestaJson(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function crearMockFetchPorUsuario(usuario: {
  id: number;
  email: string;
  personalId: number;
  nombre: string;
  apellido: string;
  roles: string[];
  permisos: string[];
}) {
  return vi.fn().mockImplementation((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/auth/login')) {
      return Promise.resolve(respuestaJson({ token: 'token-test', usuario }));
    }
    if (url.includes('/auth/yo')) {
      return Promise.resolve(respuestaJson(usuario));
    }
    return Promise.resolve(respuestaJson([]));
  });
}

describe('App ruteo y guards', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('redirige a /login cuando el usuario no está autenticado y accede a /', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuestaJson([])));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument();
    });
  });

  it('muestra Home en / tras iniciar sesión como Administrador y permite navegar a /roles-usuarios', async () => {
    vi.stubGlobal(
      'fetch',
      crearMockFetchPorUsuario({
        id: 1,
        email: 'admin@ees7.edu.ar',
        personalId: 1,
        nombre: 'Carlos',
        apellido: 'Pérez',
        roles: ['Administrador'],
        permisos: ['ROLES_USUARIOS', 'ESTRUCTURA_INSTITUCIONAL'],
      }),
    );

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Correo institucional'), {
      target: { value: 'admin@ees7.edu.ar' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Bienvenido al Sistema de Gestión Institucional - EES N°7')).toBeInTheDocument();
    });

    cleanup();

    render(
      <MemoryRouter initialEntries={['/roles-usuarios']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Roles y Usuarios/i })).toBeInTheDocument();
    });
  });

  it('redirige a /sin-permiso cuando un Preceptor autenticado accede a /roles-usuarios', async () => {
    vi.stubGlobal(
      'fetch',
      crearMockFetchPorUsuario({
        id: 2,
        email: 'preceptor@ees7.edu.ar',
        personalId: 2,
        nombre: 'Lucía',
        apellido: 'Gómez',
        roles: ['Preceptor'],
        permisos: ['ESTRUCTURA_INSTITUCIONAL'],
      }),
    );

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Correo institucional'), {
      target: { value: 'preceptor@ees7.edu.ar' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Bienvenido al Sistema de Gestión Institucional - EES N°7')).toBeInTheDocument();
    });

    cleanup();

    render(
      <MemoryRouter initialEntries={['/roles-usuarios']}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/no tenés permiso|acceso denegado|sin permiso/i)).toBeInTheDocument();
    });
  });
});
