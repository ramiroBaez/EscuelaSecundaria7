import { formatFecha } from "../../../reportes/pdf/comun";
import { inscriptosDeMesa } from "../../../services/listadosExport.service";
import { armarLibro, porNombre } from "../libro";
import type { Exportador } from "../tipos";

export const exportarInscriptosMesa: Exportador<{ mesaId: number }> = async ({ mesaId }, contexto) => {
  const { mesa, intentos } = await inscriptosDeMesa(mesaId);

  return armarLibro(contexto, ["Mesa", mesa.materia.nombre, mesa.fecha], [
    {
      nombre: "Inscriptos a la mesa",
      titulo: `Mesa de examen — ${mesa.materia.nombre}`,
      contexto: [
        `Fecha: ${formatFecha(mesa.fecha)} ${mesa.hora} · Docente: ${mesa.personal.apellido}, ${mesa.personal.nombre}`,
        `Cupo: ${mesa.cupo} · Inscriptos: ${mesa.inscripciones.length}`,
      ],
      columnas: [
        { titulo: "Egresado", tipo: "texto", total: "contar" },
        { titulo: "DNI", tipo: "codigo" },
        { titulo: "Fecha de inscripción", tipo: "fecha" },
        { titulo: "Intentos", tipo: "numero" },
        { titulo: "Nota", tipo: "numero", total: "promediar" },
      ],
      filas: [...mesa.inscripciones]
        .sort((a, b) => porNombre(a.estudiante, b.estudiante))
        .map((i) => [
          `${i.estudiante.apellido}, ${i.estudiante.nombre}`,
          String(i.estudianteDni),
          i.fechaInscripcion,
          intentos.get(i.estudianteDni) ?? 0,
          i.nota,
        ]),
    },
  ]);
};
