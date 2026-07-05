import type { FormInscripcion } from '../types/formTypes/inscripcionFormTypes';
import type { TipoInscripcion } from '../types/Inscripcion';

export const formVacioInscripcion: FormInscripcion = {
  tipo: '',
};

export const TIPOS_INSCRIPCION_OPCIONES: TipoInscripcion[] = ['Normal', 'Recupera', 'Intensifica', 'Oyente'];
