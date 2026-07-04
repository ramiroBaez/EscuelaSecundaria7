import type { CargoForm, HorarioForm, FormPersonal } from '../types/formTypes/personalFormTypes';
import type { SituacionRevista } from '../types/AsignacionCargo';

export const cargoVacio: CargoForm = {
  tipo: '',
  situacionRevista: '',
  fechaIni: '',
  fechaFin: '',
};

export const horarioVacio: HorarioForm = {
  bloqueHorarioId: '',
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
