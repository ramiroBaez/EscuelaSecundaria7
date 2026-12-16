import type { Prisma } from "../generated/prisma/client";
import { NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";

/** Resultado de copiar las cursadas de un ciclo lectivo a otro. */
export type Clonacion = {
  cicloOrigenId: number;
  cursadasCreadas: number;
  horariosCreados: number;
  /** Cursadas del origen que hoy no se podrían dar de alta, y por qué. */
  omitidas: { curso: string; materia: string; motivo: string }[];
};

/**
 * El ciclo del que se copia: el indicado (tiene que ser anterior al nuevo) o, si
 * no se indica, el inmediatamente anterior por fecha de inicio.
 */
export async function resolverCicloOrigen(
  fechaIni: string,
  cicloOrigenId: number | undefined,
  tx: Prisma.TransactionClient,
): Promise<number> {
  if (cicloOrigenId !== undefined) {
    const origen = await tx.cicloLectivo.findUnique({ where: { id: cicloOrigenId } });

    if (!origen) {
      throw new NoEncontradoError("El ciclo lectivo de origen no existe");
    }
    if (origen.fechaIni >= fechaIni) {
      throw new SolicitudInvalidaError("El ciclo lectivo de origen tiene que ser anterior al nuevo");
    }
    return origen.id;
  }

  const anterior = await tx.cicloLectivo.findFirst({
    where: { fechaIni: { lt: fechaIni } },
    orderBy: { fechaIni: "desc" },
  });

  if (!anterior) {
    throw new SolicitudInvalidaError("No hay un ciclo lectivo anterior del que copiar las cursadas");
  }
  return anterior.id;
}

/**
 * Copia las cursadas (curso, materia, aula y tipo) y sus bloques horarios. No
 * arrastra nada del recorrido del año anterior: ni inscripciones, ni cargas, ni
 * asistencias, ni los profesores; la cantidad de clases arranca en 0. Los cursos
 * son comunes a todos los ciclos, así que no se copian.
 */
export async function clonarCursadas(
  cicloOrigenId: number,
  cicloDestinoId: number,
  tx: Prisma.TransactionClient,
): Promise<Clonacion> {
  const origen = await tx.cursada.findMany({
    where: { cicloLectivoId: cicloOrigenId },
    include: { curso: true, materia: true, aula: true, bloquesHorarios: true },
    orderBy: { id: "asc" },
  });

  const vigentes: typeof origen = [];
  const omitidas: Clonacion["omitidas"] = [];

  // Las mismas reglas que exige el alta de una cursada.
  for (const cursada of origen) {
    const { curso, materia, aula } = cursada;
    const motivo = !curso.activo
      ? "El curso está dado de baja"
      : !materia.activo
        ? "La materia está dada de baja"
        : !aula.habilitada
          ? "El aula no está habilitada"
          : materia.nivel !== curso.nivel
            ? "La materia y el curso son de distinto nivel"
            : null;

    if (motivo) omitidas.push({ curso: `${curso.nivel}° ${curso.nombre}`, materia: materia.nombre, motivo });
    else vigentes.push(cursada);
  }

  if (vigentes.length === 0) {
    return { cicloOrigenId, cursadasCreadas: 0, horariosCreados: 0, omitidas };
  }

  const creadas = await tx.cursada.createManyAndReturn({
    data: vigentes.map(({ cursoId, materiaId, aulaId, tipo }) => ({
      cursoId,
      materiaId,
      aulaId,
      tipo,
      cicloLectivoId: cicloDestinoId,
      cantidadClases: 0,
    })),
    select: { id: true, cursoId: true, materiaId: true },
  });

  // Curso y materia identifican una cursada dentro de un ciclo (restricción única).
  const clave = (c: { cursoId: number; materiaId: number }) => `${c.cursoId}-${c.materiaId}`;
  const nuevas = new Map(creadas.map((cursada) => [clave(cursada), cursada.id]));

  const bloques = vigentes.flatMap((cursada) =>
    cursada.bloquesHorarios.map(({ dia, horaIni, horaFin }) => ({
      cursadaId: nuevas.get(clave(cursada))!,
      dia,
      horaIni,
      horaFin,
    })),
  );
  if (bloques.length > 0) {
    await tx.bloqueHorario.createMany({ data: bloques });
  }

  return { cicloOrigenId, cursadasCreadas: creadas.length, horariosCreados: bloques.length, omitidas };
}
