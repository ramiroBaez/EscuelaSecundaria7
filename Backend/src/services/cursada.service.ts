import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, type Alcance } from "./alcance.service";
import { NoEncontradoError } from "../errors/app.error";
import { Cursada } from "../types/cursada.types";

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

export async function getAll(): Promise<CursadaListado[]> {
  return prisma.cursada.findMany({ include: cursadaListadoInclude });
}

export async function getById(id: number): Promise<CursadaDetalle> {
  const dato = await prisma.cursada.findUnique({ where: { id }, include: cursadaDetalleInclude });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(datos: Omit<Cursada, "id">): Promise<Cursada> {
  return prisma.cursada.create({ data: datos });
}

export async function update(id: number, datos: Omit<Cursada, "id">): Promise<Cursada> {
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

  const existe = await prisma.cursada.findUnique({ where: { id }, select: { id: true } });

  if (!existe) {
    throw new NoEncontradoError();
  }

  return prisma.cursada.update({ where: { id }, data: { cantidadClases } });
}

export async function remove(id: number): Promise<Cursada> {
  return prisma.cursada.delete({ where: { id } });
}
