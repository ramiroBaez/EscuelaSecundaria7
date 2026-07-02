export type CamposEspecialidad = 'nombre';

export type FormEspecialidad = Record<CamposEspecialidad, string>;

export type ErroresEspecialidad = Partial<Record<CamposEspecialidad, string>>;
