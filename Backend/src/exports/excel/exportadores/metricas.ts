import { nombreCicloLectivo } from "../../../reportes/pdf/comun";
import { metricas } from "../../../services/reportes.service";
import { armarLibro } from "../libro";
import type { Exportador } from "../tipos";

export const exportarMetricas: Exportador<{ cicloLectivoId?: number }> = async ({ cicloLectivoId }, contexto) => {
  const datos = await metricas(cicloLectivoId);
  const ciclo = nombreCicloLectivo(datos.cicloLectivo);
  const encabezado = [`Ciclo lectivo ${ciclo}`];

  return armarLibro(contexto, ["Métricas", ciclo], [
    {
      nombre: "Resumen",
      titulo: "Métricas del ciclo",
      contexto: encabezado,
      columnas: [
        { titulo: "Indicador", tipo: "texto" },
        { titulo: "Valor", tipo: "numero" },
      ],
      filas: [
        ["Estudiantes matriculados", datos.totalMatriculados],
        ["Estudiantes en condición libre (activos, a hoy)", datos.libres],
        ["Inscripciones a cursadas", datos.inscripciones],
        ["Inasistencias promedio por inscripción", datos.inasistenciasPromedio],
      ],
    },
    {
      nombre: "Matrícula por curso",
      titulo: "Matrícula por curso",
      contexto: encabezado,
      columnas: [
        { titulo: "Curso", tipo: "texto" },
        { titulo: "Matriculados", tipo: "numero", total: "sumar" },
      ],
      filas: datos.matriculaPorCurso.map((c) => [`${c.nivel}° ${c.nombre}`, c.matriculados]),
    },
    {
      nombre: "Aprobación por materia",
      titulo: "Aprobación por materia",
      contexto: encabezado,
      columnas: [
        { titulo: "Materia", tipo: "texto" },
        { titulo: "Inscriptos", tipo: "numero", total: "sumar" },
        { titulo: "Aprobados", tipo: "numero", total: "sumar" },
        { titulo: "% aprobación", tipo: "porcentaje", cociente: [2, 1] },
      ],
      filas: datos.aprobacionPorMateria.map((m) => [
        `${m.materia} (${m.nivel}° año)`,
        m.inscriptos,
        m.aprobados,
        m.inscriptos === 0 ? 0 : m.aprobados / m.inscriptos,
      ]),
    },
  ]);
};
