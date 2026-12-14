import { PERMISOS } from "../../../constants/permisos";
import { getAll } from "../../../services/estudiante.service";
import { armarLibro, coincide, describirFiltros, porNombre } from "../libro";
import type { Exportador } from "../tipos";

export const exportarEstudiantes: Exportador<{
  q?: string;
  estado?: "Regular" | "Libre" | "Desertor" | "Egresado";
  activo?: "activo" | "inactivo";
}> = async ({ q, estado, activo }, contexto) => {
  const verContactos = contexto.usuario.permisos.includes(PERMISOS.CONTACTOS_EMERGENCIA.ver);
  const estudiantes = (await getAll(contexto.alcance, verContactos))
    .filter((e) => coincide(e, q))
    .filter((e) => !estado || e.estado === estado)
    .filter((e) => !activo || e.activo === (activo === "activo"))
    .sort(porNombre);

  return armarLibro(contexto, ["Estudiantes"], [
    {
      nombre: "Estudiantes",
      titulo: "Listado de estudiantes",
      contexto: describirFiltros({ Búsqueda: q, Estado: estado, Registro: activo }),
      columnas: [
        { titulo: "Apellido", tipo: "texto", total: "contar" },
        { titulo: "Nombre", tipo: "texto" },
        { titulo: "DNI", tipo: "codigo" },
        { titulo: "CUIL", tipo: "codigo" },
        { titulo: "Libro", tipo: "numero" },
        { titulo: "Folio", tipo: "numero" },
        { titulo: "Estado", tipo: "texto" },
        { titulo: "Fecha de nacimiento", tipo: "fecha" },
        { titulo: "Edad", tipo: "numero", total: "promediar" },
        { titulo: "Nacionalidad", tipo: "texto" },
        { titulo: "Email", tipo: "texto" },
        { titulo: "Teléfono", tipo: "codigo" },
        { titulo: "Domicilio", tipo: "texto" },
        ...(verContactos ? [{ titulo: "Contactos de emergencia", tipo: "texto" as const }] : []),
      ],
      filas: estudiantes.map((e) => [
        e.apellido,
        e.nombre,
        String(e.dni),
        e.cuil,
        e.libro,
        e.folio,
        e.estado,
        e.fechaNacimiento,
        e.edad,
        e.nacionalidad,
        e.email,
        e.telefono,
        `${e.domicilio.calle} ${e.domicilio.numero}`,
        ...(verContactos
          ? [
              e.contactosEmergencia
                .filter((c) => c.activo)
                .map((c) => `${c.apellido}, ${c.nombre} (${[c.telefono, c.email].filter(Boolean).join(", ")})`)
                .join("; "),
            ]
          : []),
      ]),
    },
  ]);
};
