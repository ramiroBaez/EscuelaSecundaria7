import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { Cursada } from '../types/Cursada';
import type { Licencia } from '../types/Licencia';
import { estaVigente } from './fechas';

/**
 * La asignación horaria de Profesor, vigente, cuyos bloques cubren actualmente una cursada.
 * Se excluyen las asignaciones de personalIdExcluido para no bloquearle a una persona su propia
 * cursada mientras edita su ficha.
 */
export const asignacionQueCubreCursada = (
  cursadaId: number,
  horarios: AsignacionHoraria[],
  bloques: BloqueHorario[],
  personalIdExcluido?: string,
): AsignacionHoraria | undefined =>
  horarios.find(h =>
    h.tipoCargo === 'Profesor' &&
    h.personalId !== personalIdExcluido &&
    estaVigente(h.fechaIni, h.fechaFin) &&
    h.bloqueHorarioIds.some(id => bloques.find(b => b.id === id)?.cursadaId === cursadaId)
  );

/** La licencia activa del titular de una asignación horaria (está de licencia en este momento). */
export const licenciaActivaDeAsignacion = (
  asignacionId: number,
  licencias: Licencia[],
): Licencia | undefined =>
  licencias.find(l => l.asignacionHorariaId === asignacionId && l.estado === 'Activa');

/**
 * Cursadas elegibles para una asignación de tipo Profesor: solo las del ciclo lectivo actual y,
 * de esas, solo las que no están cubiertas por otro profesor vigente — salvo que se esté cargando
 * una suplencia (situacionRevista 'Suplente') sobre un titular que se encuentre de licencia.
 */
export const cursadasDisponiblesParaHorario = (
  situacionRevista: string,
  cursadas: Cursada[],
  cicloLectivoActualId: number | undefined,
  horarios: AsignacionHoraria[],
  bloques: BloqueHorario[],
  licencias: Licencia[],
  personalIdExcluido?: string,
): Cursada[] =>
  cursadas.filter(c => {
    if (c.cicloLectivoId !== cicloLectivoActualId) return false;
    const cubridora = asignacionQueCubreCursada(c.id, horarios, bloques, personalIdExcluido);
    if (!cubridora) return true;
    return situacionRevista === 'Suplente' && licenciaActivaDeAsignacion(cubridora.id, licencias) !== undefined;
  });
