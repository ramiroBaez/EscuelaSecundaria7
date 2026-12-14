import { nombreCicloLectivo } from "../../../reportes/pdf/comun";
import { boletin } from "../../../services/reportes.service";
import { armarLibro } from "../libro";
import type { Exportador } from "../tipos";

export const exportarBoletin: Exportador<{ dni: number; cicloLectivoId?: number }> = async (
  { dni, cicloLectivoId },
  contexto,
) => {
  const { estudiante, cicloLectivo, curso, periodos, materias, asistencia } = await boletin(dni, cicloLectivoId);
  const ciclo = nombreCicloLectivo(cicloLectivo);

  return armarLibro(contexto, ["Boletín", ciclo, estudiante.apellido, estudiante.nombre], [
    {
      nombre: "Boletín",
      titulo: `Boletín — Ciclo lectivo ${ciclo}`,
      contexto: [
        `Estudiante: ${estudiante.apellido}, ${estudiante.nombre} · DNI ${estudiante.dni}`,
        `Curso: ${curso ? `${curso.nivel}° ${curso.nombre}` : "Sin matrícula en este ciclo"}`,
        `Libro ${estudiante.libro} · Folio ${estudiante.folio}`,
      ],
      columnas: [
        { titulo: "Materia", tipo: "texto", total: "contar" },
        ...periodos.map((p) => ({ titulo: p.descripcion, tipo: "numero" as const, grupo: "Períodos de carga" })),
        { titulo: "Nota final", tipo: "numero", total: "promediar" },
        { titulo: "Estado", tipo: "texto" },
        { titulo: "Inasistencias", tipo: "numero", total: "sumar" },
      ],
      filas: materias.map((m) => [
        m.intensificacion ? `${m.materia} (intensificación)` : m.materia,
        ...periodos.map((p) => m.notas[p.id]?.calificacion ?? null),
        m.notaFinal,
        m.estado,
        m.inasistencias,
      ]),
      notas: [
        `Asistencia institucional del ciclo: ${asistencia.faltasCompletas} faltas completas, ` +
          `${asistencia.mediasFaltas} medias faltas (${asistencia.justificadas} justificadas).`,
      ],
    },
  ]);
};
