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
import { PERMISOS, type ClaveRecurso } from '../constants/permisos';
import type { UsuarioAutenticado } from '../types/Auth';

type Accion = 'ver' | 'crear' | 'editar' | 'eliminar';
const codigos = (clave: ClaveRecurso, acciones: Accion[]) => acciones.map(a => PERMISOS[clave][a]);
const TODAS: Accion[] = ['ver', 'crear', 'editar', 'eliminar'];
const GESTION: Accion[] = ['ver', 'crear', 'editar'];
const claves = Object.keys(PERMISOS) as ClaveRecurso[];

const CONDUCCION = [
  ...(['PERSONAL', 'ASIGNACIONES_HORARIAS', 'ESTUDIANTES', 'DOMICILIOS', 'CONTACTOS_EMERGENCIA', 'PERIODOS_CARGA',
    'CICLOS_LECTIVOS', 'INSCRIPCIONES', 'INSCRIPCIONES_MESA', 'MATRICULAS', 'MESAS_EXAMEN'] as ClaveRecurso[])
    .flatMap(c => codigos(c, GESTION)),
  ...(['CURSOS', 'CURSADAS', 'REPORTES'] as ClaveRecurso[]).flatMap(c => codigos(c, ['ver'])),
  ...(['AULAS', 'BLOQUES_HORARIOS', 'MATERIAS', 'ORIENTACIONES'] as ClaveRecurso[]).flatMap(c => codigos(c, TODAS)),
];

/** Copia de `PERMISOS_POR_ROL` del back: los tests deciden la UI por permiso, igual que la app. */
export const PERMISOS_POR_ROL_PRUEBA: Record<RolSistema, string[]> = {
  Administrador: claves.flatMap(c => codigos(c, TODAS)),
  Directivo: CONDUCCION,
  Vicedirectivo: CONDUCCION,
  Secretario: CONDUCCION,
  Prosecretario: CONDUCCION,
  Preceptor: [
    ...codigos('ASISTENCIAS_INSTITUCIONALES', GESTION),
    ...(['ESTUDIANTES', 'MATRICULAS', 'INSCRIPCIONES', 'DOMICILIOS', 'CONTACTOS_EMERGENCIA', 'CURSOS', 'CURSADAS',
      'MATERIAS', 'AULAS', 'CICLOS_LECTIVOS', 'BLOQUES_HORARIOS'] as ClaveRecurso[]).flatMap(c => codigos(c, ['ver'])),
  ],
  Docente: [
    ...(['CARGAS_NUMERICAS', 'CARGAS_VALORATIVAS', 'CARGAS_INTENSIFICACION', 'ASISTENCIAS_INSTITUCIONALES'] as ClaveRecurso[])
      .flatMap(c => codigos(c, GESTION)),
    ...(['PERIODOS_CARGA', 'ESTUDIANTES', 'INSCRIPCIONES', 'CURSOS', 'CURSADAS', 'MATERIAS', 'AULAS', 'CICLOS_LECTIVOS',
      'MATRICULAS', 'BLOQUES_HORARIOS', 'ASIGNACIONES_HORARIAS', 'PERSONAL'] as ClaveRecurso[]).flatMap(c => codigos(c, ['ver'])),
  ],
  EMATP: claves.flatMap(c => codigos(c, ['ver'])),
};

const permisosDe = (roles: RolSistema[]) => [...new Set(roles.flatMap(rol => PERMISOS_POR_ROL_PRUEBA[rol] ?? []))];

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
    permisos: permisosDe(roles),
    preferencias: { temaOscuro: false, tamanioTexto: 'normal' },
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
    tienePermiso: (codigo) => roles !== null && permisosDe(roles).includes(codigo),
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
    reiniciarBusquedas: vi.fn(),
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
    mostrarError: vi.fn(),
    ...toastOverrides,
  };
  const temaValue: TemaContextType = {
    esOscuro: false,
    cambiarTema: vi.fn(),
    aplicarTema: vi.fn(),
    ...temaOverrides,
  };
  const tamanioValue: TamanioTextoContextType = {
    tamanio: 'normal',
    aumentarTamanio: vi.fn(),
    disminuirTamanio: vi.fn(),
    aplicarTamanio: vi.fn(),
    ...tamanioOverrides,
  };
  const busquedaValue = crearBusquedaFalsa(busquedaOverrides);
  const cicloValue: CicloLectivoContextType = {
    cicloLectivoActivoId: 1,
    seleccionarCicloLectivoActivo: vi.fn(),
    reiniciarCicloLectivoActivo: vi.fn(),
    recargarCiclosLectivos: vi.fn(),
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
