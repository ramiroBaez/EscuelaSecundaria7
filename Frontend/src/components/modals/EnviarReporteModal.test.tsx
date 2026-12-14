import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import EnviarReporteModal from './EnviarReporteModal';
import * as api from '../../services/api';
import { renderConAuth } from '../../test/helpers';
import type { ContactoEmergencia } from '../../types/ContactoEmergencia';

const contacto = (id: number, nombre: string, activo = true) =>
  ({ id, nombre, apellido: 'Ramos', email: `${nombre}@ejemplo.com`, activo }) as ContactoEmergencia;

describe('EnviarReporteModal', () => {
  it('envía a los contactos elegidos y explica los omitidos', async () => {
    const apiFetch = vi.spyOn(api, 'apiFetch').mockResolvedValue({
      queued: [],
      skipped: [{ contactId: 1, nombre: 'Luz Ramos', motivo: 'SUPPRESSED' }],
    });
    renderConAuth(
      <EnviarReporteModal
        estudiante={{
          dni: 100,
          apellido: 'Ramos',
          nombre: 'Carolina',
          contactosEmergencia: [contacto(1, 'Luz'), contacto(2, 'Juan'), contacto(3, 'Baja', false)],
        }}
        tipo="boletin"
        titulo="Boletín 2026"
        cicloLectivoId={4}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    fireEvent.click(screen.getByRole('checkbox', { name: /Juan/ }));
    fireEvent.click(screen.getByRole('button', { name: /Enviar/ }));

    expect(await screen.findByRole('status')).toHaveTextContent('Luz Ramos: el correo rebotó');
    expect(JSON.parse(String(apiFetch.mock.calls[0][1]?.body))).toEqual({
      estudianteDni: 100,
      tipo: 'boletin',
      cicloLectivoId: 4,
      contactIds: [1],
    });
  });
});
