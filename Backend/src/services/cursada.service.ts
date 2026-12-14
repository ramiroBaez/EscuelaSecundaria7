import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, type Alcance } from "./alcance.service";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { Cursada } from "../types/cursada.types";
import { recalcularRegularidadDeCursada, sumarInasistencias } from "./rendimiento.service";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo las entidades "padre" a las que pertenece.
 */
const cursadaListadoInclude = {
  curso: true,
  materia: true,
  aula: true,
  cicloLectivo: true,
} satisfies Prisma.CursadaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padres + bloques horarios. NO se incluyen inscripciones (llevan notas): el Docente
 * y el Preceptor tienen `ver` de cursadas y verían las de cualquier cursada.
 * Las inscripciones se consultan por `/inscripciones`, que sí aplica el alcance.
 */
const cursadaDetalleInclude = {
  curso: true,
  materia: true,
  aula: true,
  cicloLectivo: true,
  bloquesHorarios: true,
} satisfies Prisma.CursadaInclude;

export type CursadaListado = Prisma.CursadaGetPayload<{
  include: typeof cursadaListadoInclude;
}>;

export type CursadaDetalle = Prisma.CursadaGetPayload<{
  include: typeof cursadaDetalleInclude;
}>;

export async function getAll(where?: Prisma.CursadaWhereInput): Promise<CursadaListado[]> {
  return prisma.cursada.findMany({ where, include: cursadaListadoInclude });
}

export async function getById(id: number): Promise<CursadaDetalle> {
  const dato = await prisma.cursada.findUnique({ where: { id }, include: cursadaDetalleInclude });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/**
 * Reglas de la cursada. Solo se validan las referencias que cambian: editar la
 * cantidad de clases de una cursada vieja no tiene que fallar porque su materia
 * o su aula se dieron de baja después.
 * - La materia es del mismo nivel que el curso.
 * - El aula está habilitada; el curso y la materia, activos.
 */
async function validarReferencias(
  referencias: { cursoId: number; materiaId: number; aulaId: number },
  cambios: { curso: boolean; materia: boolean; aula: boolean },
): Promise<void> {
  const [curso, materia, aula] = await Promise.all([
    prisma.curso.findUnique({ where: { id: referencias.cursoId } }),
    prisma.materia.findUnique({ where: { id: referencias.materiaId } }),
    prisma.aula.findUnique({ where: { id: referencias.aulaId } }),
  ]);

  if (!curso) throw new SolicitudInvalidaError("El curso no existe");
  if (!materia) throw new SolicitudInvalidaError("La materia no existe");
  if (!aula) throw new SolicitudInvalidaError("El aula no existe");

  if ((cambios.curso || cambios.materia) && curso.nivel !== materia.nivel) {
    throw new SolicitudInvalidaError(
      `La materia es de nivel ${materia.nivel} y el curso de nivel ${curso.nivel}: tienen que coincidir`,
    );
  }

  if (cambios.curso && !curso.activo) throw new ConflictoError("El curso está dado de baja");
  if (cambios.materia && !materia.activo) throw new ConflictoError("La materia está dada de baja");
  if (cambios.aula && !aula.habilitada) throw new ConflictoError("El aula no está habilitada");
}

export async function create(datos: Omit<Cursada, "id">): Promise<Cursada> {
  await validarReferencias(datos, { curso: true, materia: true, aula: true });
  return prisma.cursada.create({ data: datos });
}

export async function update(id: number, datos: Partial<Omit<Cursada, "id">>): Promise<Cursada> {
  const actual = await prisma.cursada.findUnique({ where: { id } });

  if (!actual) {
    throw new NoEncontradoError();
  }

  await validarReferencias(
    {
      cursoId: datos.cursoId ?? actual.cursoId,
      materiaId: datos.materiaId ?? actual.materiaId,
      aulaId: datos.aulaId ?? actual.aulaId,
    },
    {
      curso: datos.cursoId !== undefined && datos.cursoId !== actual.cursoId,
      materia: datos.materiaId !== undefined && datos.materiaId !== actual.materiaId,
      aula: datos.aulaId !== undefined && datos.aulaId !== actual.aulaId,
    },
  );

  return prisma.cursada.update({ where: { id }, data: datos });
}

/**
 * Actualiza solo la cantidad de clases dictadas. Para el Docente aplica su alcance:
 * una cursada que no dicta responde 404, igual que si no existiera.
 */
export async function actualizarCantidadClases(
  id: number,
  cantidadClases: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<Cursada> {
  if (alcance.cursadasIds !== null && !alcance.cursadasIds.includes(id)) {
    throw new NoEncontradoError();
  }

  const existe = await prisma.cursada.findUnique({
    where: { id },
    select: { id: true, cicloLectivo: { select: { actual: true } } },
  });

  if (!existe) {
    throw new NoEncontradoError();
  }

  if (!existe.cicloLectivo.actual) {
    throw new ConflictoError("No se puede cambiar la cantidad de clases de una cursada de un ciclo lectivo histórico");
  }

  // No puede quedar por debajo de las inasistencias ya cargadas a algún inscripto.
  const inscripciones = await prisma.inscripcion.findMany({
    where: { cursadaId: id },
    select: {
      cargasNumericas: { select: { inasistencias: true } },
      cargasValorativas: { select: { inasistencias: true } },
    },
  });
  const maximo = Math.max(
    0,
    ...inscripciones.map((i) => sumarInasistencias(i.cargasNumericas, i.cargasValorativas)),
  );
  if (cantidadClases < maximo) {
    throw new ConflictoError(
      `La cantidad de clases no puede ser menor a las inasistencias ya cargadas (${maximo})`,
    );
  }

  const actualizada = await prisma.cursada.update({ where: { id }, data: { cantidadClases } });
  await recalcularRegularidadDeCursada(id);
  return actualizada;
}

export async function remove(id: number): Promise<Cursada> {
  return prisma.cursada.delete({ where: { id } });
}
