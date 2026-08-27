import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Aula } from "../types/aula.types";

/**
 * Aula no pertenece a ninguna entidad "padre": el listado no requiere include.
 */
export type AulaListado = Aula;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * lista de hijos (1:N).
 */
const aulaDetalleInclude = {
  cursadas: true,
} satisfies Prisma.AulaInclude;

export type AulaDetalle = Prisma.AulaGetPayload<{ include: typeof aulaDetalleInclude }>;

export async function getAll(): Promise<AulaListado[]> {
  return prisma.aula.findMany();
}

export async function getById(id: number): Promise<AulaDetalle | null> {
  return prisma.aula.findUnique({ where: { id }, include: aulaDetalleInclude });
}

export async function create(datos: Omit<Aula, "id">): Promise<Aula> {
  return prisma.aula.create({ data: datos });
}

export async function update(id: number, datos: Omit<Aula, "id">): Promise<Aula> {
  return prisma.aula.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Aula> {
  return prisma.aula.delete({ where: { id } });
}
