import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { BotonExportar } from './BotonExportar';
import { renderConAuth } from '../../test/helpers';

const exportar = () => fireEvent.click(screen.getByRole('button', { name: /Exportar a Excel/ }));

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('BotonExportar', () => {
  it('pide el archivo con los filtros activos y lo guarda con el nombre del servidor', async () => {
    const fetchFalso = vi.spyOn(window, 'fetch').mockResolvedValue(
      new Response('xlsx', {
        headers: { 'content-disposition': "attachment; filename=\"Metricas.xlsx\"; filename*=UTF-8''M%C3%A9tricas.xlsx" },
      }),
    );
    URL.createObjectURL = vi.fn().mockReturnValue('blob:x');
    URL.revokeObjectURL = vi.fn();
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('Métricas.xlsx');
    });
    renderConAuth(<BotonExportar ruta="/exportaciones/estudiantes" parametros={{ q: 'ana', estado: '', curso: null }} />);

    exportar();

    await waitFor(() => expect(clic).toHaveBeenCalled());
    expect(String(fetchFalso.mock.calls[0][0])).toMatch(/\/exportaciones\/estudiantes\?q=ana$/);
  });

  it('muestra el mensaje del servidor si falla', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ mensaje: 'Sin permiso' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      }),
    );
    const { toastValue } = renderConAuth(<BotonExportar ruta="/exportaciones/personal" />);

    exportar();

    await waitFor(() => expect(toastValue.mostrarError).toHaveBeenCalledWith('Sin permiso'));
  });
});
