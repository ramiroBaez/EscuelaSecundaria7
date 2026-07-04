import type { TipoCargo } from '../types/AsignacionCargo';

/** Orden institucional de mayor a menor jerarquía. */
export const JERARQUIA_CARGOS: TipoCargo[] = [
  'Directivo',
  'Vicedirectivo',
  'Secretario',
  'Prosecretario',
  'EMATP',
  'Preceptor',
  'Profesor',
];

export const TIPO_CARGO_OPCIONES: TipoCargo[] = JERARQUIA_CARGOS;

/** Rol de sistema que le corresponde a cada cargo al crear su usuario. */
export const ROL_POR_CARGO: Record<TipoCargo, string> = {
  Directivo: 'Directivo',
  Vicedirectivo: 'Vicedirectivo',
  Secretario: 'Secretario',
  Prosecretario: 'Prosecretario',
  EMATP: 'EMATP',
  Preceptor: 'Preceptor',
  Profesor: 'Docente',
};

/** Entre varios cargos de una misma persona, el de mayor jerarquía institucional. */
export const cargoDeMayorJerarquia = <T extends { tipo: TipoCargo }>(cargos: T[]): T | undefined =>
  cargos.reduce<T | undefined>((mayor, actual) => {
    if (!mayor) return actual;
    return JERARQUIA_CARGOS.indexOf(actual.tipo) < JERARQUIA_CARGOS.indexOf(mayor.tipo) ? actual : mayor;
  }, undefined);

/** Cargos cuyo personal se vincula a cursadas mediante asignaciones horarias. */
const CARGOS_CON_ASIGNACION_HORARIA: readonly string[] = ['Profesor', 'Preceptor'];

export const tieneCargoConAsignacionHoraria = (cargos: { tipo: string }[]): boolean =>
  cargos.some(c => CARGOS_CON_ASIGNACION_HORARIA.includes(c.tipo));
