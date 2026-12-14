import { nombreCicloLectivo } from "../../../reportes/pdf/comun";
import { matriculadosDeCurso } from "../../../services/listadosExport.service";
import { armarLibro, coincide, describirFiltros, porNombre } from "../libro";
import type { Exportador } from "../tipos";

export const exportarMatriculados: Exportador<{ cursoId: number; q?: string }> = async ({ cursoId, q }, contexto) => {
  const { curso, ciclo, matriculas } = await matriculadosDeCurso(cursoId, contexto.alcance);
  const nombreCurso = `${curso.nivel}° ${curso.nombre}`;

  return armarLibro(contexto, ["Matriculados", nombreCurso], [
    {
      nombre: "Matriculados",
      titulo: `Matriculados — ${nombreCurso}`,
      contexto: [`Ciclo lectivo ${nombreCicloLectivo(ciclo)}`, ...describirFiltros({ Búsqueda: q })],
      columnas: [
        { titulo: "Apellido", tipo: "texto", total: "contar" },
        { titulo: "Nombre", tipo: "texto" },
        { titulo: "DNI", tipo: "codigo" },
        { titulo: "Estado", tipo: "texto" },
        { titulo: "Fecha de matriculación", tipo: "fecha" },
      ],
      filas: matriculas
        .filter((m) => coincide(m.estudiante, q))
        .sort((a, b) => porNombre(a.estudiante, b.estudiante))
        .map((m) => [m.estudiante.apellido, m.estudiante.nombre, String(m.estudiante.dni), m.estudiante.estado, m.fecha]),
    },
  ]);
};
