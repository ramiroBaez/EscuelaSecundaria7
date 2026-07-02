import type { FormEspecialidad } from '../types/formTypes/especialidadFormTypes';

export const formVacioEspecialidad: FormEspecialidad = {
  nombre: '',
};

export const CAMPOS_ESPECIALIDAD: {
  label: string;
  name: 'nombre';
  type: string;
  placeholder: string;
}[] = [
  { label: 'Nombre', name: 'nombre', type: 'text', placeholder: 'Ej: Economía' },
];
