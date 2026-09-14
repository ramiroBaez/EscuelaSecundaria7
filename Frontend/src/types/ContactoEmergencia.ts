import type { Persona } from './Persona';
import type { Estudiante } from './Estudiante';

export interface ContactoEmergencia extends Persona {
  id: number;
  estudianteDni: number;
  estudiante: Estudiante;
}
