export type CamposLicencia = 'asignacionCargoId' | 'estado' | 'motivo' | 'fechaIni' | 'fechaFin';

export type FormLicencia = Record<CamposLicencia, string>;

export type ErroresLicencia = Partial<Record<CamposLicencia, string>>;
