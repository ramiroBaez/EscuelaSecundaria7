import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '../services/api';
import { useApiFetch } from './useApiFetch';

describe('useApiFetch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('no dispara peticiones cuando path es null', () => {
    const spy = vi.spyOn(apiModule, 'apiFetch');
    const { result } = renderHook(() => useApiFetch<string[]>(null));

    expect(spy).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('carga datos exitosamente y expone setData', async () => {
    vi.spyOn(apiModule, 'apiFetch').mockResolvedValue([{ id: 1, nombre: '1A' }]);
    const { result } = renderHook(() => useApiFetch<Array<{ id: number; nombre: string }>>('/cursos'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.data).toEqual([{ id: 1, nombre: '1A' }]);
    });
    expect(result.current.error).toBeNull();

    act(() => {
      result.current.setData([{ id: 2, nombre: '2B' }]);
    });
    expect(result.current.data).toEqual([{ id: 2, nombre: '2B' }]);
  });

  it('captura errores de apiFetch en error y limpia cuando vuelve a null', async () => {
    vi.spyOn(apiModule, 'apiFetch').mockRejectedValue(new apiModule.ApiError('Sin permisos', 403));

    const { result, rerender } = renderHook(
      ({ path }: { path: string | null }) => useApiFetch(path),
      { initialProps: { path: '/roles' as string | null } },
    );

    await waitFor(() => {
      expect(result.current.error).toBe('Sin permisos');
      expect(result.current.loading).toBe(false);
    });

    rerender({ path: null });
    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });
});
