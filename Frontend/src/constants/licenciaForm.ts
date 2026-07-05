import type { FormLicencia } from '../types/formTypes/licenciaFormTypes';
import type { EstadoLicencia } from '../types/Licencia';

export const formVacioLicencia: FormLicencia = {
  asignacionHorariaId: '',
  estado:              'Activa',
  motivo:              '',
  fechaIni:            '',
  fechaFin:            '',
};

export const ESTADOS_LICENCIA_OPCIONES: EstadoLicencia[] = ['Activa', 'Finalizada'];
