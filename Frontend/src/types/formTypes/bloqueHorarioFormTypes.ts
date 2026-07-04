export type CamposBloqueHorario = 'dia' | 'horaIni' | 'horaFin';

export type FormBloqueHorario = Record<CamposBloqueHorario, string>;

export type ErroresBloqueHorario = Partial<Record<CamposBloqueHorario, string>>;
