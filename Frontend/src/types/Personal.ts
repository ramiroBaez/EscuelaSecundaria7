import type { Persona } from './Persona';
import type { AsignacionHoraria, AsignacionHorariaDetalle } from './AsignacionHoraria';
import type { MesasDeExamen } from './MesasDeExamen';
import type { Rol } from './Rol';

/** Estado de la cuenta de un Personal (lo trae `/personal`, sin la contraseña). */
export interface UsuarioResumen {
  id: number;
  activo: boolean;
}

export interface Personal extends Persona {
  id: number;
  fechaIngreso: string;
  usuario?: UsuarioResumen | null;
}

export interface PersonalDetalle extends Personal {
  asignaciones: AsignacionHoraria[];
  mesasDeExamen: MesasDeExamen[];
  usuario: (UsuarioResumen & { roles: Rol[] }) | null;
}

/** Respuesta de `GET /api/auth/yo/perfil`: el Personal del usuario logueado con su cuenta y cargos. */
export interface PerfilPropio extends Personal {
  usuario: (UsuarioResumen & { roles: Rol[] }) | null;
  asignaciones: AsignacionHorariaDetalle[];
}
