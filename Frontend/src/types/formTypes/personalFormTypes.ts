export type BloqueLibreForm = {
  // Presente si reutiliza un bloque laboral existente; ausente si es nuevo (se crea al guardar).
  id?: number;
  dia: string;
  horaIni: string;
  horaFin: string;
};

export type HorarioForm = {
  tipoCargo: string;
  situacionRevista: string;
  fechaIni: string;
  fechaFin: string;
  // Profesor: la asignación ocupa todos los bloques de esta cursada.
  cursadaId: string;
  // Resto de los cargos (incluido Preceptor): bloques horarios propios (día + horario),
  // se reutilizan o se crean al guardar.
  bloquesLibres: BloqueLibreForm[];
};

export type CamposPrincipalesPersonal = 'apellido' | 'nombre' | 'email' | 'dni' | 'cuil' | 'telefono';

export type FormPersonal = Record<CamposPrincipalesPersonal, string> & {
  horarios: HorarioForm[];
};

export type ErroresPrincipalesPersonal = Partial<Record<CamposPrincipalesPersonal, string>>;

export type ErroresHorario = Partial<Record<
  'tipoCargo' | 'situacionRevista' | 'fechaIni' | 'fechaFin' | 'cursadaId' | 'bloquesLibres',
  string
>>;

export type ErroresBloqueLibre = Partial<Record<'dia' | 'horaIni' | 'horaFin', string>>;
