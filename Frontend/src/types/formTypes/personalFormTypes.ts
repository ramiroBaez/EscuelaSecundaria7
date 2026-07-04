export type HorarioForm = {
  tipoCargo: string;
  bloqueHorarioId: string;
  situacionRevista: string;
  fechaIni: string;
  fechaFin: string;
};

export type CamposPrincipalesPersonal = 'apellido' | 'nombre' | 'email' | 'dni' | 'cuil' | 'telefono';

export type FormPersonal = Record<CamposPrincipalesPersonal, string> & {
  horarios: HorarioForm[];
};

export type ErroresPrincipalesPersonal = Partial<Record<CamposPrincipalesPersonal, string>>;
export type ErroresHorario = Partial<Record<keyof HorarioForm, string>>;
