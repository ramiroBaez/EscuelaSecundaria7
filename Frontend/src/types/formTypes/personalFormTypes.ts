export type CargoForm = {
  tipo: string;
  situacionRevista: string;
  fechaIni: string;
  fechaFin: string;
};

export type HorarioForm = {
  bloqueHorarioId: string;
  fechaIni: string;
  fechaFin: string;
};

export type CamposPrincipalesPersonal = 'apellido' | 'nombre' | 'email' | 'dni' | 'cuil' | 'telefono';

export type FormPersonal = Record<CamposPrincipalesPersonal, string> & {
  cargos: CargoForm[];
  horarios: HorarioForm[];
};

export type ErroresPrincipalesPersonal = Partial<Record<CamposPrincipalesPersonal, string>>;
export type ErroresCargo = Partial<Record<keyof CargoForm, string>>;
export type ErroresHorario = Partial<Record<keyof HorarioForm, string>>;
