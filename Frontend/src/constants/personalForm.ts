import type { HorarioForm, FormPersonal } from '../types/formTypes/personalFormTypes';
import type { SituacionRevista } from '../types/AsignacionHoraria';

export const horarioVacio: HorarioForm = {
  tipoCargo: '',
  bloqueHorarioId: '',
  situacionRevista: '',
  fechaIni: '',
  fechaFin: '',
};

export const formVacioPersonal: FormPersonal = {
  apellido: '',
  nombre: '',
  email: '',
  dni: '',
  cuil: '',
  telefono: '',
  horarios: [{ ...horarioVacio }],
};

export const SITUACION_REVISTA_OPCIONES: SituacionRevista[] = [
  'Titular',
  'Provisional',
  'Suplente',
  'Titular Interino',
  'Servicio Provisorio',
];
