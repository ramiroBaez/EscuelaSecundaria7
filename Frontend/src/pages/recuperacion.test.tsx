import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import OlvideContrasenia from './OlvideContrasenia';
import RestablecerContrasenia from './RestablecerContrasenia';
import * as api from '../services/api';
import { renderConAuth } from '../test/helpers';

const apiFetch = vi.spyOn(api, 'apiFetch');
const escribir = (etiqueta: string, valor: string) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue({ mensaje: 'Hecho' });
});

describe('pages/OlvideContrasenia', () => {
  it('pide el enlace y muestra la respuesta', async () => {
    renderConAuth(<OlvideContrasenia />);

    escribir('Correo institucional', 'ana@ees7.edu.ar');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Hecho');
    expect(apiFetch).toHaveBeenCalledWith('/auth/forgot-password', expect.objectContaining({ method: 'POST' }));
  });
});

describe('pages/RestablecerContrasenia', () => {
  const abrir = () => renderConAuth(<RestablecerContrasenia />, { rutaInicial: '/restablecer-contrasenia#token=abc123' });
  const guardar = () => fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));

  it('no envía si las contraseñas no coinciden', async () => {
    abrir();

    escribir('Contraseña nueva', 'NuevaClave2026');
    escribir('Repetí la contraseña', 'otraClave2026');
    guardar();

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('manda el token del enlace con la contraseña nueva', async () => {
    abrir();

    escribir('Contraseña nueva', 'NuevaClave2026');
    escribir('Repetí la contraseña', 'NuevaClave2026');
    guardar();

    expect(await screen.findByRole('status')).toHaveTextContent('Hecho');
    expect(JSON.parse(String(apiFetch.mock.calls[0][1]?.body))).toEqual({
      token: 'abc123',
      newPassword: 'NuevaClave2026',
    });
  });

  it('avisa si el enlace no trae token', () => {
    renderConAuth(<RestablecerContrasenia />, { rutaInicial: '/restablecer-contrasenia' });

    expect(screen.getByRole('alert')).toHaveTextContent('incompleto');
  });
});
