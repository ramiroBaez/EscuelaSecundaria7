export type CamposSuplencia = 'personalSuplenteId' | 'fechaIni' | 'fechaFin';

export type FormSuplencia = Record<CamposSuplencia, string>;

export type ErroresSuplencia = Partial<Record<CamposSuplencia, string>>;
