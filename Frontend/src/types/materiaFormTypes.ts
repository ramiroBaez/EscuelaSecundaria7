export type CamposMateria = 'nombre' | 'anio';

export type FormMateria = Record<CamposMateria, string>;

export type ErroresMateria = Partial<Record<CamposMateria, string>>;
