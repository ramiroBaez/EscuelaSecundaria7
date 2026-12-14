import { ROLES, GESTION, SOLO_ADMIN, type RolSistema } from './roles';

/**
 * Roles habilitados para ver cada sección de la app. Es la fuente única que
 * usan tanto `PrivateRoute` (protege las rutas en `App.tsx`) como el Sidebar
 * (oculta los links a los que el usuario no tiene acceso), para que las dos
 * capas de defensa en profundidad no se desalineen entre sí.
 *
 * Se deriva de `Backend/src/constants/roles.ts` (`PERMISOS_POR_ROL`):
 * conducción y EMATP tienen "ver" sobre casi todo el catálogo, pero solo
 * conducción (+ Administrador) puede crear/editar.
 */
export const ACCESO = {
  // Administración de usuarios y roles: exclusivo del Administrador.
  ROLES_USUARIOS: SOLO_ADMIN,

  // Recursos humanos: gestión de personal, acotada a conducción + EMATP (consulta).
  RECURSOS_HUMANOS: [...GESTION, ROLES.EMATP],

  // Estructura institucional (materias, cursos, orientaciones, aulas, ciclos lectivos).
  ESTRUCTURA_INSTITUCIONAL: [...GESTION, ROLES.EMATP],

  // Trayectorias > Estudiantes: conducción + EMATP + Preceptor (consulta de sus cursos).
  TRAYECTORIAS_ESTUDIANTES: [...GESTION, ROLES.EMATP, ROLES.PRECEPTOR],

  // Trayectorias > Mesas de examen: gestión académica, sin Preceptor.
  TRAYECTORIAS_MESAS_EXAMEN: [...GESTION, ROLES.EMATP],

  // Índice de la sección Trayectorias: unión de sus dos sub-secciones.
  TRAYECTORIAS: [...GESTION, ROLES.EMATP, ROLES.PRECEPTOR],

  // Seguimiento > Mis Cursadas: Docente sobre las que dicta, y el Administrador sobre todas.
  // La conducción consulta las cursadas desde Estructura institucional.
  SEGUIMIENTO_CURSADAS: [ROLES.DOCENTE, ROLES.ADMINISTRADOR],

  // Seguimiento > Intensificaciones: solo quien carga o audita notas (los de conducción no
  // tienen `ver` de cargas de intensificación: sus notas salen de Reportes).
  SEGUIMIENTO_INTENSIFICACIONES: [ROLES.ADMINISTRADOR, ROLES.DOCENTE, ROLES.EMATP],

  // Seguimiento > Períodos de carga: solo conducción (planificación del ciclo).
  SEGUIMIENTO_PERIODOS_CARGA: GESTION,

  // Seguimiento > Mis Cursos: Preceptor y Docente sobre sus propios cursos/cursadas.
  SEGUIMIENTO_MIS_CURSOS: [ROLES.PRECEPTOR, ROLES.DOCENTE, ROLES.ADMINISTRADOR],

  // Índice de la sección Seguimiento: unión de sus sub-secciones (EMATP entra por Intensificaciones).
  SEGUIMIENTO: [...GESTION, ROLES.DOCENTE, ROLES.PRECEPTOR, ROLES.EMATP],

  // Reportes y estadísticas: mismo alcance de consulta que estructura institucional.
  REPORTES: [...GESTION, ROLES.EMATP],
} as const satisfies Record<string, RolSistema[]>;

/**
 * Roles que pueden entrar a cada ruta que aparece como tarjeta (Home y páginas índice). Se busca
 * por prefijo, de la más específica a la más general. Una ruta que no está acá no se filtra.
 */
const ACCESO_POR_RUTA: [string, readonly RolSistema[]][] = [
  ['/seguimiento-evaluacion/intensificaciones', ACCESO.SEGUIMIENTO_INTENSIFICACIONES],
  ['/seguimiento-evaluacion/periodos-carga', ACCESO.SEGUIMIENTO_PERIODOS_CARGA],
  ['/seguimiento-evaluacion/mis-cursos', ACCESO.SEGUIMIENTO_MIS_CURSOS],
  ['/seguimiento-evaluacion/cursadas', ACCESO.SEGUIMIENTO_CURSADAS],
  ['/seguimiento-evaluacion', ACCESO.SEGUIMIENTO],
  ['/trayectorias-estudiantiles/estudiantes', ACCESO.TRAYECTORIAS_ESTUDIANTES],
  ['/trayectorias-estudiantiles/mesas-examen', ACCESO.TRAYECTORIAS_MESAS_EXAMEN],
  ['/trayectorias-estudiantiles', ACCESO.TRAYECTORIAS],
  ['/estructura-institucional', ACCESO.ESTRUCTURA_INSTITUCIONAL],
  ['/recursos-humanos', ACCESO.RECURSOS_HUMANOS],
  ['/reportes-estadisticas', ACCESO.REPORTES],
  ['/roles-usuarios', ACCESO.ROLES_USUARIOS],
];

/** `true` si el usuario puede entrar a la ruta (según su rol); las rutas sin regla son libres. */
export function puedeAccederARuta(
  url: string,
  tieneRol: (...roles: RolSistema[]) => boolean,
): boolean {
  const regla = ACCESO_POR_RUTA.find(([prefijo]) => url === prefijo || url.startsWith(prefijo + '/'));
  return !regla || tieneRol(...regla[1]);
}
