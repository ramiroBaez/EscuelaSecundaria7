export type TipoAsistencia = 'Asistencia Completa' | 'Falta Completa' | 'Media Falta' | 'Falta Justificada';

export interface AsistenciaInstitucional {
  id: number;
  legajoEstudiante: number;
  fecha: string;
  tipo: TipoAsistencia;
}
