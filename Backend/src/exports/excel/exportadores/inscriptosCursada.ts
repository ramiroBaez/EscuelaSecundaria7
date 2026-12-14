import { PERMISOS } from "../../../constants/permisos";
import { nombreCicloLectivo } from "../../../reportes/pdf/comun";
import { inscriptosDeCursada } from "../../../services/listadosExport.service";
import { porcentajeAsistencia, sumarInasistencias } from "../../../services/rendimiento.service";
import { armarLibro, porNombre } from "../libro";
import type { Exportador } from "../tipos";

const PERMISO_DE_NOTAS = {
  Numerica: PERMISOS.CARGAS_NUMERICAS.ver,
  Valorativa: PERMISOS.CARGAS_VALORATIVAS.ver,
  Intensificacion: PERMISOS.CARGAS_INTENSIFICACION.ver,
} as const;

export const exportarInscriptosCursada: Exportador<{ cursadaId: number }> = async ({ cursadaId }, contexto) => {
  const { cursada, periodos, inscripciones } = await inscriptosDeCursada(cursadaId, contexto.alcance);
  const nombreCurso = `${cursada.curso.nivel}° ${cursada.curso.nombre}`;
  // Como en pantalla: cada quien ve solo las notas que tiene permiso de ver.
  const visibles = periodos.filter((p) => contexto.usuario.permisos.includes(PERMISO_DE_NOTAS[p.tipo]));

  return armarLibro(contexto, ["Inscriptos", cursada.materia.nombre, nombreCurso], [
    {
      nombre: "Inscriptos",
      titulo: `${cursada.materia.nombre} — ${nombreCurso}`,
      contexto: [
        `Ciclo lectivo ${nombreCicloLectivo(cursada.cicloLectivo)} · ${cursada.cantidadClases} clases dictadas`,
      ],
      columnas: [
        { titulo: "Apellido", tipo: "texto", total: "contar" },
        { titulo: "Nombre", tipo: "texto" },
        { titulo: "DNI", tipo: "codigo" },
        { titulo: "Tipo", tipo: "texto" },
        { titulo: "Estado", tipo: "texto" },
        { titulo: "% asistencia", tipo: "porcentaje", total: "promediar" },
        ...visibles.map((p) => ({ titulo: p.descripcion, tipo: "numero" as const, grupo: "Períodos de carga" })),
        { titulo: "Inasistencias", tipo: "numero", total: "sumar" },
        { titulo: "Nota final", tipo: "numero", total: "promediar" },
      ],
      filas: inscripciones
        .sort((a, b) => porNombre(a.estudiante, b.estudiante))
        .map((i) => {
          const inasistencias = sumarInasistencias(i.cargasNumericas, i.cargasValorativas);
          const porcentaje = porcentajeAsistencia(cursada.cantidadClases, inasistencias);
          const notas = new Map<number, string | number | null>([
            ...i.cargasNumericas.map((c) => [c.periodoCargaId, c.calificacion] as const),
            ...i.cargasValorativas.map((c) => [c.periodoCargaId, c.calificacion] as const),
            ...i.cargasIntensificacion.map((c) => [c.periodoCargaId, c.calificacionFinal] as const),
          ]);
          return [
            i.estudiante.apellido,
            i.estudiante.nombre,
            String(i.estudiante.dni),
            i.tipo,
            i.estado,
            porcentaje === null ? null : Math.round(porcentaje) / 100,
            ...visibles.map((p) => notas.get(p.id) ?? null),
            inasistencias,
            i.notaFinal,
          ];
        }),
    },
  ]);
};
