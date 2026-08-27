import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { AsistenciaInstitucional } from "../types/asistenciaInstitucional.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const asistenciaInstitucionalListadoInclude = {
  estudiante: true,
} satisfies Prisma.AsistenciaInstitucionalInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * AsistenciaInstitucional no tiene hijos: coincide con el listado.
 */
const asistenciaInstitucionalDetalleInclude = {
  estudiante: true,
} satisfies Prisma.AsistenciaInstitucionalInclude;

export type AsistenciaInstitucionalListado = Prisma.AsistenciaInstitucionalGetPayload<{
  include: typeof asistenciaInstitucionalListadoInclude;
}>;

export type AsistenciaInstitucionalDetalle = Prisma.AsistenciaInstitucionalGetPayload<{
  include: typeof asistenciaInstitucionalDetalleInclude;
}>;

export async function getAll(): Promise<AsistenciaInstitucionalListado[]> {
  return prisma.asistenciaInstitucional.findMany({
    include: asistenciaInstitucionalListadoInclude,
  });
}

export async function getById(id: number): Promise<AsistenciaInstitucionalDetalle | null> {
  return prisma.asistenciaInstitucional.findUnique({
    where: { id },
    include: asistenciaInstitucionalDetalleInclude,
  });
}

export async function create(datos: Omit<AsistenciaInstitucional, "id">): Promise<AsistenciaInstitucional> {
  return prisma.asistenciaInstitucional.create({ data: datos });
}

export async function update(id: number, datos: Omit<AsistenciaInstitucional, "id">): Promise<AsistenciaInstitucional> {
  return prisma.asistenciaInstitucional.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<AsistenciaInstitucional> {
  return prisma.asistenciaInstitucional.delete({ where: { id } });
}
