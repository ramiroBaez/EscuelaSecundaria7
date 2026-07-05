import type { FormCarga } from '../types/formTypes/cargaFormTypes';
import type { NotaConceptual } from '../types/CargaConceptual';

export const formVacioCarga: FormCarga = {
  calificacion: '',
  inasistencias: '',
};

export const NOTAS_CONCEPTUALES_OPCIONES: NotaConceptual[] = ['TEA', 'TEP', 'TED'];
