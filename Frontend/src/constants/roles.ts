/**
 * Nombres de rol del sistema (@unique en la tabla Rol). Copia de los roles
 * que siembra `Backend/src/constants/roles.ts` / `PERMISOS_POR_ROL`. Se usa
 * junto con `useAuth().tieneRol(...roles)` para proteger rutas (PrivateRoute)
 * y para mostrar/ocultar links y acciones según el rol del usuario logueado.
 */
export const ROLES = {
  ADMINISTRADOR: "Administrador",
  DIRECTIVO: "Directivo",
  VICEDIRECTIVO: "Vicedirectivo",
  SECRETARIO: "Secretario",
  PROSECRETARIO: "Prosecretario",
  PRECEPTOR: "Preceptor",
  DOCENTE: "Docente",
  EMATP: "EMATP",
} as const;

export type RolSistema = (typeof ROLES)[keyof typeof ROLES];

/**
 * Equipo de conducción: los cuatro roles que en `PERMISOS_POR_ROL` comparten
 * exactamente el mismo conjunto de permisos (gestión de personal, estructura
 * institucional, trayectorias, periodos de carga, etc.).
 */
export const CONDUCCION: RolSistema[] = [
  ROLES.DIRECTIVO,
  ROLES.VICEDIRECTIVO,
  ROLES.SECRETARIO,
  ROLES.PROSECRETARIO,
];

/** Conducción + Administrador: gestión (alta/edición) de la mayoría de los recursos. */
export const GESTION: RolSistema[] = [ROLES.ADMINISTRADOR, ...CONDUCCION];

/** Solo el Administrador: borrado físico y administración de usuarios/roles. */
export const SOLO_ADMIN: RolSistema[] = [ROLES.ADMINISTRADOR];
