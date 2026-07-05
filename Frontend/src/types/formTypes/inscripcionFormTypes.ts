export type CamposInscripcion = 'tipo';

export type FormInscripcion = Record<CamposInscripcion, string>;

export type ErroresInscripcion = Partial<Record<CamposInscripcion, string>>;
