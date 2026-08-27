import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CargaIntensificacion } from "../types/cargaIntensificacion.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * las dos entidades "padre" a las que pertenece.
 */
const cargaIntensificacionListadoInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaIntensificacionInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * CargaIntensificacion no tiene hijos: coincide con el listado.
 */
const cargaIntensificacionDetalleInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaIntensificacionInclude;

export type CargaIntensificacionListado = Prisma.CargaIntensificacionGetPayload<{
  include: typeof cargaIntensificacionListadoInclude;
}>;

export type CargaIntensificacionDetalle = Prisma.CargaIntensificacionGetPayload<{
  include: typeof cargaIntensificacionDetalleInclude;
}>;

export async function getAll(): Promise<CargaIntensificacionListado[]> {
  return prisma.cargaIntensificacion.findMany({
    include: cargaIntensificacionListadoInclude,
  });
}

export async function getById(id: number): Promise<CargaIntensificacionDetalle | null> {
  return prisma.cargaIntensificacion.findUnique({
    where: { id },
    include: cargaIntensificacionDetalleInclude,
  });
}

export async function create(datos: Omit<CargaIntensificacion, "id">): Promise<CargaIntensificacion> {
  return prisma.cargaIntensificacion.create({ data: datos });
}

export async function update(id: number, datos: Omit<CargaIntensificacion, "id">): Promise<CargaIntensificacion> {
  return prisma.cargaIntensificacion.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CargaIntensificacion> {
  return prisma.cargaIntensificacion.delete({ where: { id } });
}
