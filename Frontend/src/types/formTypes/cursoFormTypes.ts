export type CamposCurso = 'nivel' | 'division' | 'turno' | 'especialidadId';

export type FormCurso = Record<CamposCurso, string>;

export type ErroresCurso = Partial<Record<CamposCurso, string>>;
