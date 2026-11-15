import type { TipoCalificacion } from './PeriodoCarga';
import type { CicloLectivo } from './CicloLectivo';
import type { Nivel, Turno } from './Curso';

/** Nota de un período de carga: numérica, valorativa (TEA/TEP/TED) o calificación final de intensificación. */
export interface NotaDePeriodo {
  calificacion: number | string | null;
  inasistencias: number | null;
}

export interface FilaTotalizadora {
  inscripcionId: number;
  cursadaId: number;
  materia: string;
  tipo: string;
  estado: string;
  notaFinal: number | null;
  /** `true` si esta fila es una intensificación que se cursa en este curso. */
  intensificacion: boolean;
  inasistencias: number;
  /** Por id de período de carga. */
  notas: Record<number, NotaDePeriodo>;
}

export interface EstudianteTotalizadora {
  id: number;
  dni: number;
  apellido: string;
  nombre: string;
  estado: string;
  activo: boolean;
  filas: FilaTotalizadora[];
}

/** Respuesta de `GET /api/reportes/totalizadora/:cursoId`. */
export interface Totalizadora {
  curso: { id: number; nivel: Nivel; nombre: string; turno: Turno };
  cicloLectivo: CicloLectivo;
  periodos: { id: number; descripcion: string; tipo: TipoCalificacion; fechaIni: string; fechaFin: string }[];
  estudiantes: EstudianteTotalizadora[];
}
