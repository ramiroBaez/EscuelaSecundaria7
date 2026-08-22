export interface CargaIntensificacion {
  id: number;
  inscripcionId: number;
  periodoCargaId: number;
  // La cursada en la que efectivamente se intensificó: puede ser distinta de la cursada
  // de la Inscripcion original (se intensifica la misma materia en otro curso/comisión).
  cursadaId: number;
  calificacionFinal: number;
}
