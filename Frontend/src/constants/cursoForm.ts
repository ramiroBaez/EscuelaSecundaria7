import type { FormCurso } from '../types/formTypes/cursoFormTypes';
import type { Turno } from '../types/Curso';

export const formVacioCurso: FormCurso = {
  nivel:    '',
  division: '',
  turno:    '',
};

export const NIVELES_OPCIONES = [1, 2, 3, 4, 5, 6];

export const DIVISIONES_OPCIONES = ['A', 'B', 'C', 'D', 'E', 'F'];

export const TURNOS_OPCIONES: { value: Turno; label: string }[] = [
  { value: 'Maniana', label: 'Mañana' },
  { value: 'Tarde',    label: 'Tarde'  },
  { value: 'Noche',    label: 'Noche'  },
];

export const turnoLabel = (turno: Turno): string =>
  TURNOS_OPCIONES.find(t => t.value === turno)?.label ?? turno;
