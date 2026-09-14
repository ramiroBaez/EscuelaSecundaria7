import type { Estudiante } from './Estudiante';

export interface Domicilio {
  id: number;
  estudianteDni: number;
  calle: string;
  numero: number;
  estudiante: Estudiante;
}
