import { useApiFetch } from './useApiFetch';
import { cicloLectivoActual, type CicloLectivo } from '../types/CicloLectivo';
import type { Estudiante } from '../types/Estudiante';
import type { Matricula } from '../types/Matricula';

export interface MatriculadoDeCurso {
  matricula: Matricula;
  estudiante: Estudiante;
}

/**
 * Fuente única de "quiénes están matriculados en un curso": las matrículas del ciclo lectivo
 * actual con ese `cursoId`, que es lo mismo que calcula el back. No se re-deriva de las
 * inscripciones: la matrícula ya se ajusta al curso más alto cuando se inscribe a alguien.
 *
 * Se excluyen los estudiantes dados de baja, Desertores y Egresados: no tienen clase ni se les
 * pasa lista. Sin `cursoId` devuelve los matriculados de todos los cursos.
 */
export function useMatriculadosDeCurso(cursoId?: number | null) {
  const { data: matriculasData, loading: loadingMatriculas, error: errorMatriculas } = useApiFetch<Matricula[]>('/matriculas');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useApiFetch<Estudiante[]>('/estudiantes');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useApiFetch<CicloLectivo[]>('/ciclos-lectivos');

  const cicloActual = cicloLectivoActual(ciclosData ?? []);
  const estudiantes = estudiantesData ?? [];

  const matriculados: MatriculadoDeCurso[] = (matriculasData ?? [])
    .filter(m => cicloActual !== undefined && m.cicloLectivoId === cicloActual.id)
    .filter(m => cursoId == null || m.cursoId === cursoId)
    .map(matricula => ({ matricula, estudiante: estudiantes.find(e => e.dni === matricula.estudianteDni) }))
    .filter((x): x is MatriculadoDeCurso => x.estudiante !== undefined)
    .filter(({ estudiante }) => estudiante.activo && estudiante.estado !== 'Desertor' && estudiante.estado !== 'Egresado')
    .sort((a, b) => a.estudiante.apellido.localeCompare(b.estudiante.apellido));

  return {
    matriculados,
    cicloActual,
    loading: loadingMatriculas || loadingEstudiantes || loadingCiclos,
    error: errorMatriculas || errorEstudiantes || errorCiclos,
  };
}
