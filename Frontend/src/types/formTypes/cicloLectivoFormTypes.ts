export type CamposCicloLectivo = 'fechaIni' | 'fechaFin';

export type FormCicloLectivo = Record<CamposCicloLectivo, string> & {
  /** Solo en el alta: copiar las cursadas y horarios de un ciclo anterior. */
  copiarCursadas: boolean;
  /** Ciclo elegido como origen; vacío = el inmediatamente anterior. */
  cicloOrigenId: string;
};

export type ErroresCicloLectivo = Partial<Record<CamposCicloLectivo, string>>;
