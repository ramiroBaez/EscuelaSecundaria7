import { nombreCicloLectivo } from "../../../reportes/pdf/comun";
import { intensificaciones } from "../../../services/listadosExport.service";
import { armarLibro, coincide, describirFiltros, porNombre } from "../libro";
import type { Exportador } from "../tipos";

export const exportarIntensificaciones: Exportador<{ cursoId?: number; q?: string }> = async (
  { cursoId, q },
  contexto,
) => {
  const { ciclo, periodos, matriculas, inscripciones } = await intensificaciones(contexto.alcance, cursoId);
  const elegido = cursoId ? matriculas[0]?.curso : undefined;

  const filas = matriculas
    .filter((m) => coincide(m.estudiante, q))
    .sort((a, b) => porNombre(a.estudiante, b.estudiante))
    .flatMap(({ estudiante, curso }) =>
      inscripciones
        .filter((i) => i.estudianteDni === estudiante.dni)
        .map((i) => [
          `${estudiante.apellido}, ${estudiante.nombre}`,
          String(estudiante.dni),
          `${curso.nivel}° ${curso.nombre}`,
          (i.cursadaIntensificacion ?? i.cursada).materia.nombre,
          ...periodos.map(
            (p) => i.cargasIntensificacion.find((c) => c.periodoCargaId === p.id)?.calificacionFinal ?? null,
          ),
        ]),
    );

  return armarLibro(contexto, ["Intensificaciones", nombreCicloLectivo(ciclo)], [
    {
      nombre: "Intensificaciones",
      titulo: "Intensificaciones",
      contexto: [
        `Ciclo lectivo ${nombreCicloLectivo(ciclo)}`,
        ...describirFiltros({ Curso: elegido && `${elegido.nivel}° ${elegido.nombre}`, Búsqueda: q }),
      ],
      columnas: [
        { titulo: "Estudiante", tipo: "texto" },
        { titulo: "DNI", tipo: "codigo", total: "distintos" },
        { titulo: "Curso", tipo: "texto" },
        { titulo: "Materia", tipo: "texto" },
        ...periodos.map((p) => ({ titulo: p.descripcion, tipo: "numero" as const, grupo: "Períodos de carga" })),
      ],
      filas,
    },
  ]);
};
