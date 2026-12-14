import { nombreCicloLectivo } from "../../../reportes/pdf/comun";
import { totalizadora } from "../../../services/reportes.service";
import { armarLibro, coincide, describirFiltros } from "../libro";
import type { Exportador } from "../tipos";

export const exportarTotalizadora: Exportador<{ cursoId: number; cicloLectivoId?: number; q?: string }> = async (
  { cursoId, cicloLectivoId, q },
  contexto,
) => {
  const { curso, cicloLectivo, periodos, estudiantes } = await totalizadora(cursoId, cicloLectivoId);
  const nombreCurso = `${curso.nivel}° ${curso.nombre}`;

  // El estudiante se repite en cada fila (sin combinar) para que el autofiltro funcione.
  const filas = estudiantes
    .filter((e) => coincide(e, q))
    .flatMap((estudiante) => {
      const identidad = [`${estudiante.apellido}, ${estudiante.nombre}`, String(estudiante.dni)];
      if (estudiante.filas.length === 0) return [[...identidad, "Sin inscripciones en este curso"]];
      return estudiante.filas.map((fila) => [
        ...identidad,
        fila.materia,
        fila.tipo,
        ...periodos.map((p) => fila.notas[p.id]?.calificacion ?? null),
        fila.notaFinal,
        fila.estado,
        fila.inasistencias,
        fila.porcentajeAsistencia === null ? null : fila.porcentajeAsistencia / 100,
      ]);
    });

  return armarLibro(contexto, ["Totalizadora", nombreCurso], [
    {
      nombre: "Totalizadora",
      titulo: `Totalizadora — ${nombreCurso}`,
      contexto: [`Ciclo lectivo ${nombreCicloLectivo(cicloLectivo)}`, ...describirFiltros({ Búsqueda: q })],
      columnas: [
        { titulo: "Estudiante", tipo: "texto" },
        { titulo: "DNI", tipo: "codigo", total: "distintos" },
        { titulo: "Materia", tipo: "texto" },
        { titulo: "Tipo", tipo: "texto" },
        ...periodos.map((p) => ({ titulo: p.descripcion, tipo: "numero" as const, grupo: "Períodos de carga" })),
        { titulo: "Nota final", tipo: "numero", total: "promediar" },
        { titulo: "Estado", tipo: "texto" },
        { titulo: "Inasistencias", tipo: "numero", total: "sumar" },
        { titulo: "% asistencia", tipo: "porcentaje" },
      ],
      filas,
    },
  ]);
};
