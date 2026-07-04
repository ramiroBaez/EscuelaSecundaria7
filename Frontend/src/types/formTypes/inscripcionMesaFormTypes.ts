export type CamposInscripcionMesa = 'legajoEstudiante' | 'nota';

export type FormInscripcionMesa = Record<CamposInscripcionMesa, string>;

export type ErroresInscripcionMesa = Partial<Record<CamposInscripcionMesa, string>>;
