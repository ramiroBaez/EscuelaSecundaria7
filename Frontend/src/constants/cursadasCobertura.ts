import type { AsignacionHorariaDetalle } from '../types/AsignacionHoraria';
import type { Cursada } from '../types/Cursada';
import { estaVigente } from './fechas';

/**
 * La asignación horaria de Profesor, vigente, cuyos bloques cubren actualmente una cursada.
 * Se excluyen las asignaciones de personalIdExcluido para no bloquearle a una persona su propia
 * cursada mientras edita su ficha.
 *
 * Necesita el detalle (no el listado) de cada asignación: la lista de AsignacionHoraria no
 * trae bloquesHorarios/cursos, solo el detalle por id.
 */
export const asignacionQueCubreCursada = (
  cursadaId: number,
  horarios: AsignacionHorariaDetalle[],
  personalIdExcluido?: number,
): AsignacionHorariaDetalle | undefined =>
  horarios.find(h =>
    h.tipoCargo === 'Profesor' &&
    h.personalId !== personalIdExcluido &&
    estaVigente(h.fechaIni, h.fechaFin) &&
    h.bloquesHorarios.some(b => b.cursadaId === cursadaId)
  );

/**
 * La asignación horaria de Preceptor, vigente, a cargo de un curso (a diferencia del Profesor,
 * que cubre una cursada puntual por sus bloques, el Preceptor está a cargo de uno o más cursos
 * enteros, vía `cursos`).
 */
export const asignacionPreceptorDeCurso = (
  cursoId: number,
  horarios: AsignacionHorariaDetalle[],
): AsignacionHorariaDetalle | undefined =>
  horarios.find(h =>
    h.tipoCargo === 'Preceptor' &&
    estaVigente(h.fechaIni, h.fechaFin) &&
    h.cursos.some(c => c.id === cursoId)
  );

/**
 * Cursadas elegibles para una asignación de tipo Profesor: solo las del ciclo lectivo actual y,
 * de esas, solo las que no están cubiertas por otro profesor vigente.
 */
export const cursadasDisponiblesParaHorario = (
  cursadas: Cursada[],
  cicloLectivoActualId: number | undefined,
  horarios: AsignacionHorariaDetalle[],
  personalIdExcluido?: number,
): Cursada[] =>
  cursadas.filter(c => {
    if (c.cicloLectivoId !== cicloLectivoActualId) return false;
    return asignacionQueCubreCursada(c.id, horarios, personalIdExcluido) === undefined;
  });
