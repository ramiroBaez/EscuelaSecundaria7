import type { Estudiante } from './Estudiante';

// Valores sin espacios: coinciden con los nombres reales del enum de Prisma. El `@map()` del
// schema solo afecta el valor guardado en la columna, no la serialización JSON del cliente
// (mismo caso que SituacionRevista, ver types/AsignacionHoraria.ts).
export type TipoAsistencia = 'AsistenciaCompleta' | 'FaltaCompleta' | 'MediaFalta';

const TIPO_ASISTENCIA_LABELS: Record<TipoAsistencia, string> = {
  AsistenciaCompleta: 'Asistencia Completa',
  FaltaCompleta: 'Falta Completa',
  MediaFalta: 'Media Falta',
};

export function tipoAsistenciaLabel(tipo: TipoAsistencia): string {
  return TIPO_ASISTENCIA_LABELS[tipo];
}

export interface AsistenciaInstitucional {
  id: number;
  estudianteDni: number;
  fecha: string;
  tipo: TipoAsistencia;
  justificada: boolean;
  estudiante: Estudiante;
}
