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
 * Reemplaza las asignaciones horarias de una persona con las del formulario en UN solo
 * pedido transaccional (`PUT /personal/:id/asignaciones`): las que traen `id` se actualizan
 * (conservan las coberturas que las referencian), las nuevas se crean y las que ya no están
 * se eliminan. Si algo falla, el back no aplica nada.
 * Devuelve las asignaciones resultantes de la persona.
 */
export async function sincronizarAsignaciones(
  personalId: number,
  horarios: HorarioForm[],
  bloques: BloqueHorario[],
): Promise<AsignacionHoraria[]> {
  const asignaciones = [];
  for (const horario of horarios) {
    const bloqueHorarioIds = await resolverBloques(horario, bloques);
    // No se manda `titularId`: la cobertura no se edita desde este formulario y se conserva.
    asignaciones.push({
      ...(horario.id !== undefined ? { id: horario.id } : {}),
      tipoCargo: horario.tipoCargo,
      situacionRevista: horario.situacionRevista,
      fechaIni: horario.fechaIni,
      fechaFin: horario.fechaFin || null,
      bloqueHorarioIds,
      cursoIds: horario.tipoCargo === 'Preceptor' ? horario.cursoIds : [],
    });
  }
  return apiFetch<AsignacionHoraria[]>(`/personal/${personalId}/asignaciones`, {
    method: 'PUT',
    body: JSON.stringify({ asignaciones }),
  });
}
