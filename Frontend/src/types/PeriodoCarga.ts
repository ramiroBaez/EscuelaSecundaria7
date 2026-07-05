export type TipoCalificacion = 'Numérica' | 'Valorativa';

export interface PeriodoCarga {
  id: number;
  descripcion: string;
  fechaIni: string;
  fechaFin: string;
  tipo: TipoCalificacion;
  cicloLectivoId: number;
}
