export interface InscripcionMesa {
  id: number;
  mesaId: number;
  legajoEstudiante: number;
  fechaInscripcion: string;
  nota: number | null;
  asistio: boolean;
}
