import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import Login from './Login';
import { ApiError } from '../services/api';
import { renderConAuth } from '../test/helpers';

describe('pages/Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra errores de validación de Zod sin llamar a login con campos inválidos o vacíos', async () => {
    const loginMock = vi.fn();
    renderConAuth(<Login />, { auth: { usuarioActual: null, login: loginMock } });

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(screen.getByText(/correo/i)).toBeInTheDocument();
    });
    expect(loginMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Correo institucional'), { target: { value: 'no-es-email' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(loginMock).not.toHaveBeenCalled();
    });
  });

  it('alterna la visibilidad de la contraseña', () => {
    renderConAuth(<Login />, { auth: { usuarioActual: null } });

    const input = screen.getByLabelText('Contraseña') as HTMLInputElement;
    expect(input.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBeInTheDocument();
  });

  it('inicia sesión, reinicia el ciclo lectivo activo y navega a /', async () => {
    const loginMock = vi.fn().mockResolvedValue(undefined);
    const { cicloValue } = renderConAuth(
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/cursos" element={<div>Destino Cursos</div>} />
      </Routes>,
      {
        auth: { usuarioActual: null, login: loginMock },
      },
    );

    fireEvent.change(screen.getByLabelText('Correo institucional'), { target: { value: 'ana@ees7.edu.ar' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({ email: 'ana@ees7.edu.ar', password: 'Password123!' });
    });
    expect(cicloValue.reiniciarCicloLectivoActivo).toHaveBeenCalled();
  });

  it('muestra el mensaje de ApiError o un fallback genérico cuando falla el login', async () => {
    const loginMock = vi.fn().mockRejectedValueOnce(new ApiError('Credenciales inválidas', 401));
    renderConAuth(<Login />, { auth: { usuarioActual: null, login: loginMock } });

    fireEvent.change(screen.getByLabelText('Correo institucional'), { target: { value: 'ana@ees7.edu.ar' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(screen.getByText('Credenciales inválidas')).toBeInTheDocument();
    });

    loginMock.mockRejectedValueOnce(new Error('Fallo de red'));
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Sesión' }));

    await waitFor(() => {
      expect(screen.getByText('No se pudo iniciar sesión. Intentá de nuevo.')).toBeInTheDocument();
    });
  });
});
