import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Domicilio } from "../types/domicilio.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const domicilioListadoInclude = {
  estudiante: true,
} satisfies Prisma.DomicilioInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * Domicilio no tiene hijos: coincide con el listado.
 */
const domicilioDetalleInclude = {
  estudiante: true,
} satisfies Prisma.DomicilioInclude;

export type DomicilioListado = Prisma.DomicilioGetPayload<{
  include: typeof domicilioListadoInclude;
}>;

export type DomicilioDetalle = Prisma.DomicilioGetPayload<{
  include: typeof domicilioDetalleInclude;
}>;

export async function getAll(): Promise<DomicilioListado[]> {
  return prisma.domicilio.findMany({ include: domicilioListadoInclude });
}

export async function getById(id: number): Promise<DomicilioDetalle | null> {
  return prisma.domicilio.findUnique({ where: { id }, include: domicilioDetalleInclude });
}

export async function create(datos: Omit<Domicilio, "id">): Promise<Domicilio> {
  return prisma.domicilio.create({ data: datos });
}

export async function update(id: number, datos: Omit<Domicilio, "id">): Promise<Domicilio> {
  return prisma.domicilio.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Domicilio> {
  return prisma.domicilio.delete({ where: { id } });
}
