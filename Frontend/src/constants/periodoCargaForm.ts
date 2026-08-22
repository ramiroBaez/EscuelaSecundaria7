import type { FormPeriodoCarga } from '../types/formTypes/periodoCargaFormTypes';
import type { TipoCalificacion } from '../types/PeriodoCarga';

export const formVacioPeriodoCarga: FormPeriodoCarga = {
  descripcion: '',
  tipo:        '',
  fechaIni:    '',
  fechaFin:    '',
};

export const TIPOS_PERIODO_CARGA_OPCIONES: TipoCalificacion[] = ['Numerica', 'Valorativa', 'Intensificacion'];
