export type EstadoLicencia = 'Activa' | 'Finalizada';

export interface Licencia {
  id: number;
  asignacionHorariaId: number;
  estado: EstadoLicencia;
  motivo: string;
  fechaIni: string;
  fechaFin: string;
}
