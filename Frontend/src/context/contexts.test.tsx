import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { BusquedaProvider } from './BusquedaContext';
import { CicloLectivoProvider } from './CicloLectivoContext';
import { TamanioTextoProvider } from './TamanioTextoContext';
import { TemaProvider } from './TemaContext';
import { ToastProvider } from './ToastContext';
import { useAuth } from '../hooks/useAuth';
import { useBusqueda } from '../hooks/useBusqueda';
import { useCicloLectivo } from '../hooks/useCicloLectivo';
import { useTamanioTexto } from '../hooks/useTamanioTexto';
import { useTema } from '../hooks/useTema';
import { useToast } from '../hooks/useToast';
import { EVENTO_SESION_EXPIRADA, guardarToken, obtenerToken } from '../services/api';
import * as authService from '../services/auth';
import * as apiService from '../services/api';
import { crearAuthFalso, crearUsuarioPrueba } from '../test/helpers';
import { AuthContext } from '../hooks/useAuth';

describe('Contextos del Frontend', () => {
  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.className = '';
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('AuthProvider', () => {
    function AuthConsumer() {
      const { usuarioActual, cargando, tieneRol, tienePermiso, login, logout } = useAuth();
      if (cargando) return <span>cargando</span>;
      return (
        <div>
          <span data-testid="email">{usuarioActual?.email ?? 'anonimo'}</span>
          <span data-testid="rol-admin">{String(tieneRol('Administrador'))}</span>
          <span data-testid="permiso-p1">{String(tienePermiso('p1'))}</span>
          <span data-testid="permiso-p2">{String(tienePermiso('p2'))}</span>
          <button onClick={() => void login({ email: 'adiaz@ees7.edu.ar', password: '123' })}>
            login
          </button>
          <button onClick={logout}>logout</button>
        </div>
      );
    }

    const renderConAuthReal = () =>
      render(
        // AuthProvider navega a /login al cerrar sesión y limpia las búsquedas: necesita el
        // router y el BusquedaProvider por encima, igual que en la app.
        <MemoryRouter>
          <TemaProvider>
            <TamanioTextoProvider>
              <ToastProvider>
                <BusquedaProvider>
                  <AuthProvider>
                    <AuthConsumer />
                  </AuthProvider>
                </BusquedaProvider>
              </ToastProvider>
            </TamanioTextoProvider>
          </TemaProvider>
        </MemoryRouter>,
      );

    it('sin token deja usuarioActual null y no llama obtenerIdentidad', () => {
      const spy = vi.spyOn(authService, 'obtenerIdentidad');
      renderConAuthReal();

      expect(spy).not.toHaveBeenCalled();
      expect(screen.getByTestId('email').textContent).toBe('anonimo');
      expect(screen.getByTestId('rol-admin').textContent).toBe('false');
      expect(screen.getByTestId('permiso-p1').textContent).toBe('false');
    });

    it('con token guardado hidrata identidad, permite logout y responde a sesion-expirada', async () => {
      guardarToken('tok-valido');
      const usuario = crearUsuarioPrueba(['Administrador'], { permisos: ['p1'] });
      vi.spyOn(authService, 'obtenerIdentidad').mockResolvedValue(usuario);

      renderConAuthReal();

      await waitFor(() => {
        expect(screen.getByTestId('email').textContent).toBe(usuario.email);
      });
      expect(screen.getByTestId('rol-admin').textContent).toBe('true');
      // tienePermiso decide por los códigos de permiso del usuario, no por su rol.
      expect(screen.getByTestId('permiso-p1').textContent).toBe('true');
      expect(screen.getByTestId('permiso-p2').textContent).toBe('false');

      act(() => {
        window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
      });
      expect(screen.getByTestId('email').textContent).toBe('anonimo');
    });

    it('si /auth/yo devuelve 401 al hidratar, borra el token y deja usuarioActual null', async () => {
      guardarToken('tok-roto');
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ mensaje: 'Token expirado' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      );

      renderConAuthReal();

      await waitFor(() => {
        expect(screen.getByTestId('email').textContent).toBe('anonimo');
      });
      expect(obtenerToken()).toBeNull();
    });

    it('login guarda el token y actualiza usuarioActual, logout los limpia', async () => {
      const usuario = crearUsuarioPrueba(['Preceptor'], { email: 'cgomez@ees7.edu.ar' });
      vi.spyOn(authService, 'iniciarSesion').mockResolvedValue({ token: 'nuevo-jwt', usuario });

      renderConAuthReal();

      await act(async () => {
        screen.getByText('login').click();
      });

      expect(obtenerToken()).toBe('nuevo-jwt');
      expect(screen.getByTestId('email').textContent).toBe('cgomez@ees7.edu.ar');

      act(() => {
        screen.getByText('logout').click();
      });
      expect(obtenerToken()).toBeNull();
      expect(screen.getByTestId('email').textContent).toBe('anonimo');
    });
  });

  describe('Preferencias visuales por usuario', () => {
    function Acciones() {
      const { login, logout } = useAuth();
      return (
        <div>
          <button onClick={() => void login({ email: 'x@ees7.edu.ar', password: '123' })}>login</button>
          <button onClick={logout}>logout</button>
        </div>
      );
    }

    it('al iniciar sesión aplica el tema y la letra del usuario, y al cerrarla vuelve a claro y normal', async () => {
      const usuario = crearUsuarioPrueba(['Docente'], {
        preferencias: { temaOscuro: true, tamanioTexto: 'extra_grande' },
      });
      vi.spyOn(authService, 'iniciarSesion').mockResolvedValue({ token: 'jwt', usuario });

      render(
        <MemoryRouter>
          <TemaProvider>
            <TamanioTextoProvider>
              <ToastProvider>
                <BusquedaProvider>
                  <AuthProvider>
                    <Acciones />
                  </AuthProvider>
                </BusquedaProvider>
              </ToastProvider>
            </TamanioTextoProvider>
          </TemaProvider>
        </MemoryRouter>,
      );

      await act(async () => {
        screen.getByText('login').click();
      });
      const raiz = document.documentElement;
      expect(raiz.classList.contains('dark')).toBe(true);
      expect(raiz.classList.contains('texto-extra-grande')).toBe(true);

      act(() => {
        screen.getByText('logout').click();
      });
      expect(raiz.classList.contains('dark')).toBe(false);
      expect(raiz.classList.contains('texto-extra-grande')).toBe(false);
    });
  });

  describe('ToastProvider, TemaProvider, TamanioTextoProvider, BusquedaProvider y CicloLectivoProvider', () => {
    it('ToastProvider muestra mensaje y se oculta automáticamente al expirar el timer', () => {
      vi.useFakeTimers();
      function Consumer() {
        const { mostrarToast } = useToast();
        return <button onClick={() => mostrarToast('Guardado OK')}>mostrar</button>;
      }

      render(
        <ToastProvider>
          <Consumer />
        </ToastProvider>,
      );

      act(() => {
        screen.getByText('mostrar').click();
      });
      expect(screen.getByText('Guardado OK')).toBeInTheDocument();

      act(() => {
        vi.runAllTimers();
      });
      expect(screen.queryByText('Guardado OK')).toBeNull();
    });

    it('TemaProvider alterna clase dark y remueve theme-switching tras 300ms', () => {
      vi.useFakeTimers();
      function Consumer() {
        const { esOscuro, cambiarTema } = useTema();
        return <button onClick={cambiarTema}>{esOscuro ? 'oscuro' : 'claro'}</button>;
      }

      render(
        <TemaProvider>
          <Consumer />
        </TemaProvider>,
      );

      expect(document.documentElement.classList.contains('dark')).toBe(false);
      act(() => {
        screen.getByRole('button').click();
      });
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.classList.contains('theme-switching')).toBe(true);

      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(document.documentElement.classList.contains('theme-switching')).toBe(false);
    });

    it('TamanioTextoProvider escala normal -> grande -> extra-grande sin desbordar', () => {
      function Consumer() {
        const { tamanio, aumentarTamanio, disminuirTamanio } = useTamanioTexto();
        return (
          <div>
            <span data-testid="tam">{tamanio}</span>
            <button onClick={aumentarTamanio}>+</button>
            <button onClick={disminuirTamanio}>-</button>
          </div>
        );
      }

      render(
        <TamanioTextoProvider>
          <Consumer />
        </TamanioTextoProvider>,
      );

      expect(screen.getByTestId('tam').textContent).toBe('normal');
      act(() => { screen.getByText('+').click(); });
      expect(screen.getByTestId('tam').textContent).toBe('grande');
      expect(document.documentElement.classList.contains('texto-grande')).toBe(true);

      act(() => { screen.getByText('+').click(); });
      expect(screen.getByTestId('tam').textContent).toBe('extra-grande');
      expect(document.documentElement.classList.contains('texto-extra-grande')).toBe(true);

      // No supera extra-grande
      act(() => { screen.getByText('+').click(); });
      expect(screen.getByTestId('tam').textContent).toBe('extra-grande');

      act(() => { screen.getByText('-').click(); });
      act(() => { screen.getByText('-').click(); });
      act(() => { screen.getByText('-').click(); });
      expect(screen.getByTestId('tam').textContent).toBe('normal');
      expect(document.documentElement.classList.contains('texto-grande')).toBe(false);
    });

    it('BusquedaProvider comparte y actualiza búsquedas y filtros', () => {
      function Consumer() {
        const { busqueda, setBusqueda, filtroEstadoPersonal, setFiltroEstadoPersonal } = useBusqueda();
        return (
          <div>
            <span data-testid="b">{busqueda}</span>
            <span data-testid="f">{filtroEstadoPersonal}</span>
            <button onClick={() => { setBusqueda('garcia'); setFiltroEstadoPersonal('todos'); }}>
              filtrar
            </button>
          </div>
        );
      }

      render(
        <BusquedaProvider>
          <Consumer />
        </BusquedaProvider>,
      );

      expect(screen.getByTestId('f').textContent).toBe('activo');
      act(() => { screen.getByText('filtrar').click(); });
      expect(screen.getByTestId('b').textContent).toBe('garcia');
      expect(screen.getByTestId('f').textContent).toBe('todos');
    });

    it('CicloLectivoProvider toma el ciclo actual por defecto, guarda selección en sessionStorage y la reinicia', async () => {
      vi.spyOn(apiService, 'apiFetch').mockResolvedValue([
        { id: 1, fechaIni: '2024-03-01', fechaFin: '2024-12-15', actual: false },
        { id: 3, fechaIni: '2026-03-01', fechaFin: '2026-12-15', actual: true },
      ]);

      function Consumer() {
        const { cicloLectivoActivoId, seleccionarCicloLectivoActivo, reiniciarCicloLectivoActivo } = useCicloLectivo();
        return (
          <div>
            <span data-testid="ciclo">{String(cicloLectivoActivoId)}</span>
            <button onClick={() => seleccionarCicloLectivoActivo(1)}>elegir-1</button>
            <button onClick={reiniciarCicloLectivoActivo}>reiniciar</button>
          </div>
        );
      }

      render(
        <AuthContext.Provider value={crearAuthFalso(['Administrador'])}>
          <CicloLectivoProvider>
            <Consumer />
          </CicloLectivoProvider>
        </AuthContext.Provider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('ciclo').textContent).toBe('3');
      });

      act(() => { screen.getByText('elegir-1').click(); });
      expect(screen.getByTestId('ciclo').textContent).toBe('1');
      expect(sessionStorage.getItem('cicloLectivoActivoId')).toBe('1');

      // Reiniciar descarta la elección de la sesión: vuelve al ciclo actual y no queda nada guardado.
      act(() => { screen.getByText('reiniciar').click(); });
      expect(screen.getByTestId('ciclo').textContent).toBe('3');
      expect(sessionStorage.getItem('cicloLectivoActivoId')).toBeNull();
    });
  });
});
