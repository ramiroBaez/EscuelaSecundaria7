export type CamposCargaIntensificacion = 'cursadaId' | 'calificacionFinal';

export type FormCargaIntensificacion = Record<CamposCargaIntensificacion, string>;

export type ErroresCargaIntensificacion = Partial<Record<CamposCargaIntensificacion, string>>;
