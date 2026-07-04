export type CamposPeriodoIntensificacion = 'fechaIni' | 'fechaFin';

export type FormPeriodoIntensificacion = Record<CamposPeriodoIntensificacion, string>;

export type ErroresPeriodoIntensificacion = Partial<Record<CamposPeriodoIntensificacion, string>>;
