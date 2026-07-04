export type CamposAsignacionHoraria = 'bloqueHorarioId' | 'fechaIni' | 'fechaFin';

export type FormAsignacionHoraria = Record<CamposAsignacionHoraria, string>;

export type ErroresAsignacionHoraria = Partial<Record<CamposAsignacionHoraria, string>>;
