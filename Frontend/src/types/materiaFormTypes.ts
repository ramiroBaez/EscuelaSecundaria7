export type CamposMateria = 'nombre' | 'nivel';

export type FormMateria = Record<CamposMateria, string>;

export type ErroresMateria = Partial<Record<CamposMateria, string>>;
