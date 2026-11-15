import { afterEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from './api';
import { iniciarSesion, obtenerIdentidad } from './auth';

describe('servicios/auth', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('iniciarSesion envía POST /auth/login mapeando password a contrasenia', async () => {
    const mockResp = { token: 'jwt', usuario: { id: 1 } };
    const spy = vi.spyOn(apiModule, 'apiFetch').mockResolvedValue(mockResp);

    const res = await iniciarSesion({ email: 'adiaz@ees7.edu.ar', password: 'secreta' });

    expect(res).toEqual(mockResp);
    expect(spy).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'adiaz@ees7.edu.ar', contrasenia: 'secreta' }),
    });
  });

  it('obtenerIdentidad consulta GET /auth/yo', async () => {
    const usuario = { id: 1, email: 'adiaz@ees7.edu.ar', roles: ['Administrador'], permisos: [] };
    const spy = vi.spyOn(apiModule, 'apiFetch').mockResolvedValue(usuario);

    const res = await obtenerIdentidad();

    expect(res).toEqual(usuario);
    expect(spy).toHaveBeenCalledWith('/auth/yo');
  });
});
