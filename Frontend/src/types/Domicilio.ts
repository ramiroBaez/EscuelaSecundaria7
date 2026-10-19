import type { Estudiante } from './Estudiante';

/** Un domicilio puede ser compartido por varios estudiantes (hermanos). */
export interface Domicilio {
  id: number;
  calle: string;
  numero: number;
}

export interface DomicilioDetalle extends Domicilio {
  estudiantes: Estudiante[];
}
