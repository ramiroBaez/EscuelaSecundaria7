export type CamposMatricula = 'cursoId' | 'fecha';

export type FormMatricula = Record<CamposMatricula, string>;

export type ErroresMatricula = Partial<Record<CamposMatricula, string>>;
