import type { FormBloqueHorario } from '../types/formTypes/bloqueHorarioFormTypes';
import type { DiaSemana } from '../types/BloqueHorario';

export const formVacioBloqueHorario: FormBloqueHorario = {
  dia:     '',
  horaIni: '',
  horaFin: '',
};

export const DIAS_SEMANA_OPCIONES: DiaSemana[] = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
