import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Inscripcion } from "../types/inscripcion.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo las entidades "padre" a las que pertenece
 * (cursadaIntensificacion es opcional).
 */
const inscripcionListadoInclude = {
  estudiante: true,
  cursada: true,
  cursadaIntensificacion: true,
} satisfies Prisma.InscripcionInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padres + listas de hijos (cargas numéricas, valorativas y de intensificación).
 */
const inscripcionDetalleInclude = {
  estudiante: true,
  cursada: true,
  cursadaIntensificacion: true,
  cargasIntensificacion: true,
  cargasNumericas: true,
  cargasValorativas: true,
} satisfies Prisma.InscripcionInclude;

export type InscripcionListado = Prisma.InscripcionGetPayload<{
  include: typeof inscripcionListadoInclude;
}>;

export type InscripcionDetalle = Prisma.InscripcionGetPayload<{
  include: typeof inscripcionDetalleInclude;
}>;

export async function getAll(): Promise<InscripcionListado[]> {
  return prisma.inscripcion.findMany({ include: inscripcionListadoInclude });
}

export async function getById(id: number): Promise<InscripcionDetalle | null> {
  return prisma.inscripcion.findUnique({
    where: { id },
    include: inscripcionDetalleInclude,
  });
}

export async function create(datos: Omit<Inscripcion, "id">): Promise<Inscripcion> {
  return prisma.inscripcion.create({ data: datos });
}

export async function update(id: number, datos: Omit<Inscripcion, "id">): Promise<Inscripcion> {
  return prisma.inscripcion.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Inscripcion> {
  return prisma.inscripcion.delete({ where: { id } });
}
