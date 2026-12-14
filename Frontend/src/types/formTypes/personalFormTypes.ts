export type BloqueLibreForm = {
  // Uno o más días (ej. "Todos los días" o un rango como Lunes a Viernes), todos a la misma hora.
  dias: string[];
  horaIni: string;
  horaFin: string;
};

export type HorarioForm = {
  // Id de la AsignacionHoraria que se está editando; ausente en las filas nuevas.
  id?: number;
  tipoCargo: string;
  situacionRevista: string;
  fechaIni: string;
  fechaFin: string;
  // Profesor: las cursadas que dicta; la asignación ocupa todos sus bloques.
  cursadaIds: number[];
  // Resto de los cargos (incluido Preceptor): bloques horarios propios (día + horario),
  // se reutilizan o se crean al guardar.
  bloquesLibres: BloqueLibreForm[];
  // Preceptor: uno o más cursos a cargo (independiente de sus bloques horarios propios).
  cursoIds: number[];
};

export type CamposPrincipalesPersonal = 'apellido' | 'nombre' | 'email' | 'dni' | 'cuil' | 'telefono';

export type FormPersonal = Record<CamposPrincipalesPersonal, string> & {
  horarios: HorarioForm[];
};

export type ErroresPrincipalesPersonal = Partial<Record<CamposPrincipalesPersonal, string>>;

export type ErroresHorario = Partial<Record<
  'tipoCargo' | 'situacionRevista' | 'fechaIni' | 'fechaFin' | 'cursadaIds' | 'bloquesLibres' | 'cursoIds',
  string
>>;

export type ErroresBloqueLibre = Partial<Record<'dias' | 'horaIni' | 'horaFin', string>>;
