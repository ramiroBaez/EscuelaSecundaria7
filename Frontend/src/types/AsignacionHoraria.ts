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
  /** Vacío mientras la asignación sigue vigente. */
  fechaFin: string;
  /**
   * Presente cuando esta asignación es una suplencia: referencia a la AsignacionHoraria
   * titular que está cubriendo (mismo bloque horario, otra persona).
   */
  asignacionHorariaCubiertaId?: number;
  asignacionHorariaCubierta: AsignacionHoraria | null;
  /** Solo para Profesor: junto con `cursos` (en el detalle) determina qué cursadas dicta. */
  materiaId: number | null;
}

export interface AsignacionHorariaDetalle extends AsignacionHoraria {
  coberturas: AsignacionHoraria[];
  /** Uno o más bloques (ej. un Directivo puede tener un horario distinto cada día). */
  bloquesHorarios: BloqueHorario[];
  /** Solo para Preceptor: uno o más cursos a cargo. */
  cursos: Curso[];
}
