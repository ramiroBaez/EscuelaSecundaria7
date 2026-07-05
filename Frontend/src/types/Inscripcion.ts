export type TipoInscripcion = 'Normal' | 'Recupera' | 'Intensifica' | 'Oyente';

export type EstadoInscripcion = 'Aprobada' | 'Libre' | 'Regular' | 'Desaprobado' | 'Discontinuo';

export interface Inscripcion {
  id: number;
  legajoEstudiante: number;
  cursadaId: number;
  tipo: TipoInscripcion;
  estado: EstadoInscripcion;
  fecha: string;
  notaFinal: number | null;
}
