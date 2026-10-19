import type { Personal } from './Personal';
import type { BloqueHorario } from './BloqueHorario';
import type { Curso } from './Curso';

// La situación de revista y el tipo de cargo se definen por asignación horaria (no por un cargo
// aparte): un mismo profesor puede ser, por ejemplo, titular en una cursada y suplente en otra a la vez.
// Los valores sin espacios coinciden con los nombres reales del enum de Prisma: el `@map()` del
// schema solo afecta el valor guardado en la columna, no la serialización JSON del cliente.
export type SituacionRevista =
  | 'Titular'
  | 'Provisional'
  | 'Suplente'
  | 'TitularInterino'
  | 'ServicioProvisorio';

const SITUACION_REVISTA_LABELS: Record<SituacionRevista, string> = {
  Titular: 'Titular',
  Provisional: 'Provisional',
  Suplente: 'Suplente',
  TitularInterino: 'Titular Interino',
  ServicioProvisorio: 'Servicio Provisorio',
};

export function situacionRevistaLabel(situacion: SituacionRevista): string {
  return SITUACION_REVISTA_LABELS[situacion];
}

export type TipoCargo =
  | 'Auxiliar'
  | 'Directivo'
  | 'EMATP'
  | 'Preceptor'
  | 'Profesor'
  | 'Prosecretario'
  | 'Secretario'
  | 'Vicedirectivo';

export interface AsignacionHoraria {
  id: number;
  personalId: number;
  personal: Personal;
  tipoCargo: TipoCargo;
  situacionRevista: SituacionRevista;
  fechaIni: string;
  /** null mientras la asignación sigue vigente. */
  fechaFin: string | null;
  /**
   * Cobertura: presente cuando esta asignación es una suplencia. Referencia a la
   * AsignacionHoraria del titular que está cubriendo (mismo bloque horario, otra persona).
   */
  titularId: number | null;
  titular: AsignacionHoraria | null;
}

export interface AsignacionHorariaDetalle extends AsignacionHoraria {
  /** Asignaciones que cubren a esta (cuando esta es la del titular). */
  suplentes: AsignacionHoraria[];
  /**
   * Uno o más bloques (ej. un Directivo puede tener un horario distinto cada día).
   * En un Profesor determinan qué dicta: el curso y la materia salen de la cursada de cada bloque.
   */
  bloquesHorarios: BloqueHorario[];
  /** Solo para Preceptor: uno o más cursos a cargo. */
  cursos: Curso[];
}
