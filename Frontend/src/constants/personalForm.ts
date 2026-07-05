import type { BloqueLibreForm, HorarioForm, FormPersonal } from '../types/formTypes/personalFormTypes';
import type { SituacionRevista } from '../types/AsignacionHoraria';

export const bloqueLibreVacio: BloqueLibreForm = {
  dia: '',
  horaIni: '',
  horaFin: '',
};

export const horarioVacio: HorarioForm = {
  tipoCargo: '',
  situacionRevista: '',
  fechaIni: '',
  fechaFin: '',
  cursadaId: '',
  bloquesLibres: [{ ...bloqueLibreVacio }],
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
