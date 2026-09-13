import type { Persona } from './Persona';
import type { AsistenciaInstitucional } from './AsistenciaInstitucional';
import type { ContactoEmergencia } from './ContactoEmergencia';
import type { Domicilio } from './Domicilio';
import type { Inscripcion } from './Inscripcion';
import type { InscripcionMesa } from './InscripcionMesa';
import type { Matricula } from './Matricula';

export type EstadoEstudiante = "Regular" | "Libre" | "Desertor" | "Egresado";

export interface Estudiante extends Persona {
  id: number;
  folio: number;
  libro: number;
  estado: EstadoEstudiante;
  fechaNacimiento: string;
  nacionalidad: string;
  /** derivada de fechaNacimiento */
  edad: number;
}

export interface EstudianteDetalle extends Estudiante {
  asistencias: AsistenciaInstitucional[];
  contactosEmergencia: ContactoEmergencia[];
  domicilios: Domicilio[];
  inscripciones: Inscripcion[];
  inscripcionesMesa: InscripcionMesa[];
  matriculas: Matricula[];
}
