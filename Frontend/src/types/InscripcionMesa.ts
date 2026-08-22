export interface InscripcionMesa {
  id: number;
  mesaId: number;
  estudianteId: number;
  fechaInscripcion: string;
  nota: number | null;
  asistio: boolean;
}
