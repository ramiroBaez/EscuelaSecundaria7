import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Matricula } from "../types/matricula.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * las dos entidades "padre" a las que pertenece.
 */
const matriculaListadoInclude = {
  estudiante: true,
  curso: true,
} satisfies Prisma.MatriculaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * Matricula no tiene hijos: coincide con el listado.
 */
const matriculaDetalleInclude = {
  estudiante: true,
  curso: true,
} satisfies Prisma.MatriculaInclude;

export type MatriculaListado = Prisma.MatriculaGetPayload<{
  include: typeof matriculaListadoInclude;
}>;

export type MatriculaDetalle = Prisma.MatriculaGetPayload<{
  include: typeof matriculaDetalleInclude;
}>;

export async function getAll(): Promise<MatriculaListado[]> {
  return prisma.matricula.findMany({ include: matriculaListadoInclude });
}

export async function getById(id: number): Promise<MatriculaDetalle | null> {
  return prisma.matricula.findUnique({ where: { id }, include: matriculaDetalleInclude });
}

export async function create(datos: Omit<Matricula, "id">): Promise<Matricula> {
  return prisma.matricula.create({ data: datos });
}

export async function update(id: number, datos: Omit<Matricula, "id">): Promise<Matricula> {
  return prisma.matricula.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Matricula> {
  return prisma.matricula.delete({ where: { id } });
}
