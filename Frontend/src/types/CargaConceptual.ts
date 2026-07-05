export type NotaConceptual = 'TEA' | 'TEP' | 'TED';

export interface CargaConceptual {
  id: number;
  inscripcionId: number;
  periodoCargaId: number;
  calificacion: NotaConceptual | null;
  inasistencias: number | null;
}
