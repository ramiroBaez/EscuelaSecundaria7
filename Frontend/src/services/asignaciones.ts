import { apiFetch } from './api';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { BloqueHorario } from '../types/BloqueHorario';
import type { HorarioForm } from '../types/formTypes/personalFormTypes';

/**
 * Ids de los bloques horarios que ocupa una asignación del formulario:
 * - Profesor: todos los bloques de la cursada elegida (de ahí sale qué curso y materia dicta).
 * - Resto de los cargos (incluido Preceptor): sus bloques propios. Por cada día se reutiliza el
 *   bloque sin cursada que ya exista con el mismo día y horario, o se crea uno nuevo.
 *
 * Los bloques que se crean se agregan a `bloques`, para que las siguientes asignaciones del
 * mismo guardado los reutilicen en vez de duplicarlos.
 */
async function resolverBloques(horario: HorarioForm, bloques: BloqueHorario[]): Promise<number[]> {
  if (horario.tipoCargo === 'Profesor') {
    const cursadaId = Number(horario.cursadaId);
    return bloques.filter(b => b.cursadaId === cursadaId).map(b => b.id);
  }

  const ids: number[] = [];
  for (const bloqueLibre of horario.bloquesLibres) {
    for (const dia of bloqueLibre.dias) {
      let bloque = bloques.find(b =>
        b.cursadaId === null && b.dia === dia && b.horaIni === bloqueLibre.horaIni && b.horaFin === bloqueLibre.horaFin
      );
      if (!bloque) {
        bloque = await apiFetch<BloqueHorario>('/bloques-horarios', {
          method: 'POST',
          body: JSON.stringify({ dia, horaIni: bloqueLibre.horaIni, horaFin: bloqueLibre.horaFin }),
        });
        bloques.push(bloque);
      }
      ids.push(bloque.id);
    }
  }
  return ids;
}

/**
 * Sincroniza las asignaciones horarias de una persona con las del formulario, por id:
 * - las existentes que ya no están en el formulario se borran;
 * - las que siguen (traen `id`) se actualizan en el lugar, así conservan su id y con él las
 *   coberturas (`titular` / `suplentes`) que las referencian;
 * - las filas nuevas (sin `id`) se crean.
 * Devuelve las asignaciones resultantes de la persona.
 */
export async function sincronizarAsignaciones(
  personalId: number,
  existentes: AsignacionHoraria[],
  horarios: HorarioForm[],
  bloques: BloqueHorario[],
): Promise<AsignacionHoraria[]> {
  // Primero los borrados, para liberar los cursos de un preceptor que se reasignan en el formulario.
  const idsEnFormulario = new Set(horarios.map(h => h.id).filter(id => id !== undefined));
  for (const asignacion of existentes.filter(a => !idsEnFormulario.has(a.id))) {
    await apiFetch(`/asignaciones-horarias/${asignacion.id}`, { method: 'DELETE' });
  }

  const resultantes: AsignacionHoraria[] = [];
  for (const horario of horarios) {
    const bloqueHorarioIds = await resolverBloques(horario, bloques);
    // No se manda `titularId`: la cobertura no se edita desde este formulario y se conserva.
    const cuerpo = JSON.stringify({
      personalId,
      tipoCargo: horario.tipoCargo,
      situacionRevista: horario.situacionRevista,
      fechaIni: horario.fechaIni,
      fechaFin: horario.fechaFin || null,
      bloqueHorarioIds,
      cursoIds: horario.tipoCargo === 'Preceptor' ? horario.cursoIds : [],
    });
    const guardada = horario.id !== undefined
      ? await apiFetch<AsignacionHoraria>(`/asignaciones-horarias/${horario.id}`, { method: 'PUT', body: cuerpo })
      : await apiFetch<AsignacionHoraria>('/asignaciones-horarias', { method: 'POST', body: cuerpo });
    resultantes.push(guardada);
  }
  return resultantes;
}
