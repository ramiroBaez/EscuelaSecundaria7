import { cargosDelPersonal } from "../../../services/listadosExport.service";
import { getAll } from "../../../services/personal.service";
import { armarLibro, coincide, describirFiltros, porNombre } from "../libro";
import type { Exportador } from "../tipos";

export const exportarPersonal: Exportador<{
  q?: string;
  docencia?: "docente" | "no-docente";
  estado?: "activo" | "inactivo";
}> = async ({ q, docencia, estado }, contexto) => {
  const [todos, { docentes, vigentes }] = await Promise.all([getAll(), cargosDelPersonal()]);
  const personal = todos
    .filter((p) => coincide(p, q))
    .filter((p) => !docencia || docentes.has(p.id) === (docencia === "docente"))
    .filter((p) => !estado || p.activo === (estado === "activo"))
    .sort(porNombre);

  return armarLibro(contexto, ["Personal"], [
    {
      nombre: "Personal",
      titulo: "Listado de personal",
      contexto: describirFiltros({ Búsqueda: q, Docencia: docencia?.replace("-", " "), Estado: estado }),
      columnas: [
        { titulo: "Apellido", tipo: "texto", total: "contar" },
        { titulo: "Nombre", tipo: "texto" },
        { titulo: "DNI", tipo: "codigo" },
        { titulo: "CUIL", tipo: "codigo" },
        { titulo: "Email", tipo: "texto" },
        { titulo: "Teléfono", tipo: "codigo" },
        { titulo: "Fecha de ingreso", tipo: "fecha" },
        { titulo: "Cargos vigentes", tipo: "texto" },
        { titulo: "Estado", tipo: "texto" },
      ],
      filas: personal.map((p) => [
        p.apellido,
        p.nombre,
        String(p.dni),
        p.cuil,
        p.email,
        p.telefono,
        p.fechaIngreso,
        [...(vigentes.get(p.id) ?? [])].join(", "),
        p.activo ? "Activo" : "Inactivo",
      ]),
    },
  ]);
};
