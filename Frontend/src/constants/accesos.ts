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

  // Seguimiento > Cursadas / Intensificaciones: Docente (dicta) + conducción.
  SEGUIMIENTO_CURSADAS: [ROLES.DOCENTE, ...GESTION],

  // Seguimiento > Períodos de carga: solo conducción (planificación del ciclo).
  SEGUIMIENTO_PERIODOS_CARGA: GESTION,

  // Seguimiento > Mis Cursos: Preceptor y Docente sobre sus propios cursos/cursadas.
  SEGUIMIENTO_MIS_CURSOS: [ROLES.PRECEPTOR, ROLES.DOCENTE, ROLES.ADMINISTRADOR],

  // Índice de la sección Seguimiento: unión de sus sub-secciones.
  SEGUIMIENTO: [...GESTION, ROLES.DOCENTE, ROLES.PRECEPTOR],

  // Reportes y estadísticas: mismo alcance de consulta que estructura institucional.
  REPORTES: [...GESTION, ROLES.EMATP],
} as const satisfies Record<string, RolSistema[]>;
