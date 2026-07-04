import type { CargoForm, HorarioForm, FormPersonal } from '../types/formTypes/personalFormTypes';
import type { SituacionRevista } from '../types/AsignacionHoraria';

export const cargoVacio: CargoForm = {
  tipo: '',
  fechaIni: '',
  fechaFin: '',
};

export const horarioVacio: HorarioForm = {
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
  cargos: [{ ...cargoVacio }],
  horarios: [],
};

export const SITUACION_REVISTA_OPCIONES: SituacionRevista[] = [
  'Titular',
  'Provisional',
  'Suplente',
  'Titular Interino',
  'Servicio Provisorio',
];
