import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import Topbar from './topbar';
import Layout from './layout';
import { renderConAuth } from '../../test/helpers';

function mockMatchMedia() {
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
}

describe('components/layout Topbar y Layout', () => {
  beforeEach(() => {
    mockMatchMedia();
  });

  it('Topbar renderiza nombreEscuela, controles de tema/tamaño de letra y menú de usuario', () => {
    const { authValue } = renderConAuth(
      <Routes>
        <Route path="/" element={<Topbar nombreEscuela="EES N°7" />} />
        <Route path="/mi-perfil" element={<div>Página Perfil</div>} />
      </Routes>,
      { roles: ['Administrador'] },
    );

    expect(screen.getByText(/EES N°7|Ernesto/i)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Alternar menú' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aumentar tamaño de letra' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reducir tamaño de letra' })).toBeInTheDocument();

    const btnPerfil = screen.getByTitle('Opciones de usuario');
    fireEvent.click(btnPerfil);

    expect(screen.getByText('Ver Perfil')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Cerrar Sesión'));
    expect(authValue.logout).toHaveBeenCalled();
  });

  it('Layout renderiza la ruta hija dentro del Outlet', () => {
    renderConAuth(
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<div>Contenido Hijo</div>} />
        </Route>
      </Routes>,
      { roles: ['Administrador'] },
    );

    expect(screen.getByText('Contenido Hijo')).toBeInTheDocument();
  });
});
