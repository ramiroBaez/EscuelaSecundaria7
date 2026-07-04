export type TipoCalificacion = 'Numérica' | 'Conceptual';

export interface PeriodoCarga {
  id: number;
  descripcion: string;
  fechaIni: string;
  fechaFin: string;
  tipo: TipoCalificacion;
  cicloLectivoId: number;
}
