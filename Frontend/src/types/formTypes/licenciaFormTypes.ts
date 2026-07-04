export type CamposLicencia = 'asignacionHorariaId' | 'estado' | 'motivo' | 'fechaIni' | 'fechaFin';

export type FormLicencia = Record<CamposLicencia, string>;

export type ErroresLicencia = Partial<Record<CamposLicencia, string>>;
