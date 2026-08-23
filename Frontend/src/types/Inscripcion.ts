export type TipoInscripcion = 'Normal' | 'Recupera' | 'Intensifica' | 'Oyente';

export type EstadoInscripcion = 'Aprobada' | 'Libre' | 'Regular' | 'Desaprobado' | 'Discontinuo';

export interface Inscripcion {
  id: number;
  estudianteDni: number;
  cursadaId: number;
  tipo: TipoInscripcion;
  // Cursada en la que efectivamente intensifica cuando tipo es 'Intensifica' (puede ser
  // distinta de cursadaId: se intensifica la misma materia en otro curso/comisión). Se define
  // una única vez al inscribir y se reutiliza para todos los períodos de intensificación.
  cursadaIntensificacionId: number | null;
  estado: EstadoInscripcion;
  fecha: string;
  notaFinal: number | null;
}
