import type { MesasDeExamen } from './MesasDeExamen';
import type { Estudiante } from './Estudiante';

export interface InscripcionMesa {
  id: number;
  mesaId: number;
  estudianteDni: number;
  fechaInscripcion: string;
  nota: number | null;
  asistio: boolean;
  mesa: MesasDeExamen;
  estudiante: Estudiante;
}
