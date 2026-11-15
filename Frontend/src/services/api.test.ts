import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiFetch,
  borrarToken,
  EVENTO_SESION_EXPIRADA,
  guardarToken,
  obtenerToken,
} from './api';

describe('servicios/api', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('ApiError expone getters esNoAutenticado (401) y esProhibido (403)', () => {
    const e401 = new ApiError('No autorizado', 401);
    const e403 = new ApiError('Prohibido', 403);
    const e500 = new ApiError('Error interno', 500);

    expect(e401.esNoAutenticado).toBe(true);
    expect(e401.esProhibido).toBe(false);
    expect(e403.esNoAutenticado).toBe(false);
    expect(e403.esProhibido).toBe(true);
    expect(e500.esNoAutenticado).toBe(false);
    expect(e500.esProhibido).toBe(false);
  });

  it('gestiona el token en localStorage', () => {
    expect(obtenerToken()).toBeNull();
    guardarToken('jwt-abc');
    expect(obtenerToken()).toBe('jwt-abc');
    borrarToken();
    expect(obtenerToken()).toBeNull();
  });

  it('arma la URL con VITE_API_URL, inyecta Bearer y Content-Type cuando corresponde', async () => {
    guardarToken('tok-123');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const data = await apiFetch<{ ok: boolean }>('/cursos', {
      method: 'POST',
      body: JSON.stringify({ nombre: '1A' }),
    });

    expect(data).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toBe(`${import.meta.env.VITE_API_URL}/cursos`);
    const headers = init?.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer tok-123');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('no envía Authorization si no hay token y no pisa Content-Type personalizado', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await apiFetch('/materias', {
      method: 'POST',
      body: 'texto-plano',
      headers: { 'Content-Type': 'text/plain' },
    });

    const headers = fetchSpy.mock.calls[0][1]?.headers as Headers;
    expect(headers.get('Authorization')).toBeNull();
    expect(headers.get('Content-Type')).toBe('text/plain');
  });

  it('propaga el mensaje real del backend en errores JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ mensaje: 'Ya existe un curso igual' }), {
        status: 409,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await expect(apiFetch('/cursos')).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'Ya existe un curso igual',
    });
  });

  it('tolera respuestas de error no-JSON (ej. HTML de proxy/404)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html>Not Found</html>', {
        status: 404,
        statusText: 'Not Found',
        headers: { 'content-type': 'text/html' },
      }),
    );

    await expect(apiFetch('/inexistente')).rejects.toMatchObject({
      status: 404,
      message: 'Error 404: Not Found',
    });
  });

  it('ante 401 con token borra el token y despacha EVENTO_SESION_EXPIRADA', async () => {
    guardarToken('vencido');
    const listener = vi.fn();
    window.addEventListener(EVENTO_SESION_EXPIRADA, listener);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ mensaje: 'Token inválido' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await expect(apiFetch('/cursos')).rejects.toMatchObject({ status: 401 });
    expect(obtenerToken()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener(EVENTO_SESION_EXPIRADA, listener);
  });

  it('ante 401 sin token no despacha EVENTO_SESION_EXPIRADA', async () => {
    const listener = vi.fn();
    window.addEventListener(EVENTO_SESION_EXPIRADA, listener);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ mensaje: 'Email o contraseña incorrectos' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await expect(apiFetch('/auth/login', { method: 'POST', body: '{}' })).rejects.toMatchObject({
      status: 401,
      message: 'Email o contraseña incorrectos',
    });
    expect(listener).not.toHaveBeenCalled();

    window.removeEventListener(EVENTO_SESION_EXPIRADA, listener);
  });
});
