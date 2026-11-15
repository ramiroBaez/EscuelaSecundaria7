import { prisma } from "../config/prisma";
import { NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";

/** Ciclo pedido o, si no se pidió ninguno, el actual. */
export async function resolverCiclo(cicloLectivoId?: number) {
  const ciclo = cicloLectivoId
    ? await prisma.cicloLectivo.findUnique({ where: { id: cicloLectivoId } })
    : await prisma.cicloLectivo.findFirst({ where: { actual: true } });

  if (!ciclo) {
    if (cicloLectivoId) throw new NoEncontradoError("El ciclo lectivo no existe");
    throw new SolicitudInvalidaError("No hay un ciclo lectivo actual: indicá cicloLectivoId");
  }

  return ciclo;
}

/** Nota de una carga en un período, sin importar su tipo. */
type NotaDePeriodo = { calificacion: number | string | null; inasistencias: number | null };

/**
 * Totalizadora de un curso: por cada matriculado del ciclo, una fila por cada cursada del curso
 * donde está inscripto (más las intensificaciones que cursa en este curso), con la nota de cada
 * período de carga, la nota final, el estado y las inasistencias.
 */
export async function totalizadora(cursoId: number, cicloLectivoId?: number) {
  const curso = await prisma.curso.findUnique({ where: { id: cursoId } });

  if (!curso) {
    throw new NoEncontradoError();
  }

  const ciclo = await resolverCiclo(cicloLectivoId);

  const [periodos, cursadas, matriculas] = await Promise.all([
    prisma.periodoCarga.findMany({ where: { cicloLectivoId: ciclo.id }, orderBy: { fechaIni: "asc" } }),
    prisma.cursada.findMany({
      where: { cursoId, cicloLectivoId: ciclo.id },
      include: { materia: { select: { id: true, nombre: true } } },
    }),
    prisma.matricula.findMany({
      where: { cursoId, cicloLectivoId: ciclo.id },
      include: {
        estudiante: { select: { id: true, dni: true, apellido: true, nombre: true, estado: true, activo: true } },
      },
    }),
  ]);

  const cursadasPorId = new Map(cursadas.map((cursada) => [cursada.id, cursada]));
  const cursadasIds = [...cursadasPorId.keys()];
  const dnis = matriculas.map((matricula) => matricula.estudianteDni);

  const inscripciones = await prisma.inscripcion.findMany({
    where: {
      estudianteDni: { in: dnis },
      OR: [{ cursadaId: { in: cursadasIds } }, { cursadaIntensificacionId: { in: cursadasIds } }],
    },
    include: { cargasNumericas: true, cargasValorativas: true, cargasIntensificacion: true },
  });

  const estudiantes = matriculas
    .map(({ estudiante }) => estudiante)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre))
    .map((estudiante) => ({
      ...estudiante,
      filas: inscripciones
        .filter((inscripcion) => inscripcion.estudianteDni === estudiante.dni)
        .map((inscripcion) => {
          // Una intensificación se muestra en el curso donde se cursa la intensificación.
          const esIntensificacion = inscripcion.tipo === "Intensifica";
          const cursadaMostrada = cursadasPorId.get(
            esIntensificacion && inscripcion.cursadaIntensificacionId
              ? inscripcion.cursadaIntensificacionId
              : inscripcion.cursadaId,
          );

          if (!cursadaMostrada) return null;

          const notas: Record<number, NotaDePeriodo> = {};
          for (const carga of inscripcion.cargasNumericas) {
            notas[carga.periodoCargaId] = { calificacion: carga.calificacion, inasistencias: carga.inasistencias };
          }
          for (const carga of inscripcion.cargasValorativas) {
            notas[carga.periodoCargaId] = { calificacion: carga.calificacion, inasistencias: carga.inasistencias };
          }
          for (const carga of inscripcion.cargasIntensificacion) {
            notas[carga.periodoCargaId] = { calificacion: carga.calificacionFinal, inasistencias: null };
          }

          return {
            inscripcionId: inscripcion.id,
            cursadaId: cursadaMostrada.id,
            materia: cursadaMostrada.materia.nombre,
            tipo: inscripcion.tipo,
            estado: inscripcion.estado,
            notaFinal: inscripcion.notaFinal,
            intensificacion: esIntensificacion,
            inasistencias: Object.values(notas).reduce((total, nota) => total + (nota.inasistencias ?? 0), 0),
            notas,
          };
        })
        .filter((fila) => fila !== null),
    }));

  return {
    curso: { id: curso.id, nivel: curso.nivel, nombre: curso.nombre, turno: curso.turno },
    cicloLectivo: ciclo,
    periodos: periodos.map(({ id, descripcion, tipo, fechaIni, fechaFin }) => ({
      id,
      descripcion,
      tipo,
      fechaIni,
      fechaFin,
    })),
    estudiantes,
  };
}
