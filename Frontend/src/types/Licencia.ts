export type EstadoLicencia = 'Activa' | 'Finalizada';

export interface Licencia {
  id: number;
  asignacionCargoId: string;
  estado: EstadoLicencia;
  motivo: string;
  fechaIni: string;
  fechaFin: string;
}
