import { createElement, type ReactElement } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext, type AuthContextValue } from '../hooks/useAuth';
import { ToastContext, type ToastContextType } from '../hooks/useToast';
import { TemaContext, type TemaContextType } from '../hooks/useTema';
import { TamanioTextoContext, type TamanioTextoContextType } from '../hooks/useTamanioTexto';
import { BusquedaContext, type BusquedaContextType } from '../hooks/useBusqueda';
import { CicloLectivoContext, type CicloLectivoContextType } from '../hooks/useCicloLectivo';
import type { RolSistema } from '../constants/roles';
import type { UsuarioAutenticado } from '../types/Auth';

export function crearUsuarioPrueba(
  roles: RolSistema[],
  sobrescribir: Partial<UsuarioAutenticado> = {},
): UsuarioAutenticado {
  return {
    id: 1,
    personalId: 1,
    email: 'usuario@ees7.edu.ar',
    nombre: 'Ana',
    apellido: 'Díaz',
    roles,
    permisos: [],
    ...sobrescribir,
  };
}

export function crearAuthFalso(
  roles: RolSistema[] | null,
  sobrescribir: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    usuarioActual: roles ? crearUsuarioPrueba(roles) : null,
    personalIdActual: roles ? 1 : null,
    cargando: false,
    estaAutenticado: roles !== null,
    tieneRol: (...pedidos) => roles !== null && pedidos.some((rol) => roles.includes(rol)),
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    ...sobrescribir,
  };
}

export function crearBusquedaFalsa(
  sobrescribir: Partial<BusquedaContextType> = {},
): BusquedaContextType {
  return {
    busqueda: '',
    setBusqueda: vi.fn(),
    busquedaUsuarios: '',
    setBusquedaUsuarios: vi.fn(),
    busquedaPersonal: '',
    setBusquedaPersonal: vi.fn(),
    filtroDocencia: '',
    setFiltroDocencia: vi.fn(),
    filtroEstadoPersonal: '',
    setFiltroEstadoPersonal: vi.fn(),
    busquedaInscripciones: '',
    setBusquedaInscripciones: vi.fn(),
    busquedaMatriculados: '',
    setBusquedaMatriculados: vi.fn(),
    ...sobrescribir,
  };
}

export interface RenderConAuthOpciones extends Omit<RenderOptions, 'wrapper'> {
  roles?: RolSistema[] | null;
  rutaInicial?: string;
  auth?: Partial<AuthContextValue>;
  toast?: Partial<ToastContextType>;
  tema?: Partial<TemaContextType>;
  tamanioTexto?: Partial<TamanioTextoContextType>;
  busqueda?: Partial<BusquedaContextType>;
  cicloLectivo?: Partial<CicloLectivoContextType>;
}

/**
 * Renderiza un componente envuelto en MemoryRouter y los Providers del sistema
 * (Auth, Toast, Tema, TamanioTexto, Busqueda y CicloLectivo).
 */
export function renderConAuth(
  ui: ReactElement,
  opciones: RenderConAuthOpciones = {},
) {
  const {
    roles = null,
    rutaInicial = '/',
    auth: authOverrides,
    toast: toastOverrides,
    tema: temaOverrides,
    tamanioTexto: tamanioOverrides,
    busqueda: busquedaOverrides,
    cicloLectivo: cicloOverrides,
    ...renderOpciones
  } = opciones;

  const authValue = crearAuthFalso(roles, authOverrides);
  const toastValue: ToastContextType = {
    mostrarToast: vi.fn(),
    ...toastOverrides,
  };
  const temaValue: TemaContextType = {
    esOscuro: false,
    cambiarTema: vi.fn(),
    ...temaOverrides,
  };
  const tamanioValue: TamanioTextoContextType = {
    tamanio: 'normal',
    aumentarTamanio: vi.fn(),
    disminuirTamanio: vi.fn(),
    ...tamanioOverrides,
  };
  const busquedaValue = crearBusquedaFalsa(busquedaOverrides);
  const cicloValue: CicloLectivoContextType = {
    cicloLectivoActivoId: 1,
    seleccionarCicloLectivoActivo: vi.fn(),
    reiniciarCicloLectivoActivo: vi.fn(),
    ...cicloOverrides,
  };

  const envoltorio = ({ children }: { children: ReactElement }) =>
    createElement(
      MemoryRouter,
      { initialEntries: [rutaInicial] },
      createElement(
        AuthContext.Provider,
        { value: authValue },
        createElement(
          ToastContext.Provider,
          { value: toastValue },
          createElement(
            TemaContext.Provider,
            { value: temaValue },
            createElement(
              TamanioTextoContext.Provider,
              { value: tamanioValue },
              createElement(
                BusquedaContext.Provider,
                { value: busquedaValue },
                createElement(CicloLectivoContext.Provider, { value: cicloValue }, children),
              ),
            ),
          ),
        ),
      ),
    );

  return {
    ...render(ui, { wrapper: envoltorio as React.ComponentType<{ children: React.ReactNode }>, ...renderOpciones }),
    authValue,
    toastValue,
    temaValue,
    tamanioValue,
    busquedaValue,
    cicloValue,
  };
}

export interface RespuestaFetchMock {
  status?: number;
  ok?: boolean;
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Configura `vi.stubGlobal('fetch', ...)` para responder por coincidencia de URL
 * o con un mapa `{ '/ruta': datos }` / función resolutora.
 */
export function mockFetch(
  respuestas:
    | Record<string, unknown | RespuestaFetchMock>
    | ((url: string, init?: RequestInit) => RespuestaFetchMock | Promise<RespuestaFetchMock>),
) {
  const crearResponse = (res: RespuestaFetchMock) => {
    const status = res.status ?? 200;
    const ok = res.ok ?? (status >= 200 && status < 300);
    const hasBody = res.body !== undefined && status !== 204;
    return {
      ok,
      status,
      headers: new Headers(res.headers ?? (hasBody ? { 'content-type': 'application/json' } : {})),
      json: vi.fn().mockResolvedValue(res.body),
      text: vi.fn().mockResolvedValue(hasBody ? JSON.stringify(res.body) : ''),
    } as unknown as Response;
  };

  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (typeof respuestas === 'function') {
      return crearResponse(await respuestas(url, init));
    }

    const entrada = Object.entries(respuestas).find(([patron]) => url.includes(patron));
    if (!entrada) {
      return crearResponse({ status: 404, ok: false, body: { mensaje: `Ruta no mockeada: ${url}` } });
    }
    const valor = entrada[1];
    if (
      valor !== null &&
      typeof valor === 'object' &&
      ('status' in valor || 'body' in valor || 'ok' in valor)
    ) {
      return crearResponse(valor as RespuestaFetchMock);
    }
    return crearResponse({ status: 200, ok: true, body: valor });
  });

  vi.stubGlobal('fetch', fn);
  return fn;
}
