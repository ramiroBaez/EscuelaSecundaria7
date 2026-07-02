export type CamposCurso = 'nivel' | 'division' | 'turno';

export type FormCurso = Record<CamposCurso, string>;

export type ErroresCurso = Partial<Record<CamposCurso, string>>;
