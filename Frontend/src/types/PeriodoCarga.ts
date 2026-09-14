import type { CicloLectivo } from './CicloLectivo';
import type { CargaIntensificacion } from './CargaIntensificacion';
import type { CargaNumerica } from './CargaNumerica';
import type { CargaValorativa } from './CargaValorativa';

export type TipoCalificacion = 'Numerica' | 'Valorativa' | 'Intensificacion';

export interface PeriodoCarga {
  id: number;
  descripcion: string;
  fechaIni: string;
  fechaFin: string;
  tipo: TipoCalificacion;
  cicloLectivoId: number;
  cicloLectivo: CicloLectivo;
}

export interface PeriodoCargaDetalle extends PeriodoCarga {
  cargasIntensificacion: CargaIntensificacion[];
  cargasNumericas: CargaNumerica[];
  cargasValorativas: CargaValorativa[];
}
