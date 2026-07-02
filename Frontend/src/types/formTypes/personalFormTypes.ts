export type CargoForm = {
  tipo: string;
  situacionRevista: string;
  fechaIni: string;
  fechaFin: string;
};

export type CamposPrincipalesPersonal = 'apellido' | 'nombre' | 'email' | 'dni' | 'cuil' | 'telefono';

export type FormPersonal = Record<CamposPrincipalesPersonal, string> & {
  cargos: CargoForm[];
};

export type ErroresPrincipalesPersonal = Partial<Record<CamposPrincipalesPersonal, string>>;
export type ErroresCargo = Partial<Record<keyof CargoForm, string>>;
