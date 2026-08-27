import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CargaNumerica } from "../types/cargaNumerica.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * las dos entidades "padre" a las que pertenece.
 */
const cargaNumericaListadoInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaNumericaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * CargaNumerica no tiene hijos: coincide con el listado.
 */
const cargaNumericaDetalleInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaNumericaInclude;

export type CargaNumericaListado = Prisma.CargaNumericaGetPayload<{
  include: typeof cargaNumericaListadoInclude;
}>;

export type CargaNumericaDetalle = Prisma.CargaNumericaGetPayload<{
  include: typeof cargaNumericaDetalleInclude;
}>;

export async function getAll(): Promise<CargaNumericaListado[]> {
  return prisma.cargaNumerica.findMany({ include: cargaNumericaListadoInclude });
}

export async function getById(id: number): Promise<CargaNumericaDetalle | null> {
  return prisma.cargaNumerica.findUnique({
    where: { id },
    include: cargaNumericaDetalleInclude,
  });
}

export async function create(datos: Omit<CargaNumerica, "id">): Promise<CargaNumerica> {
  return prisma.cargaNumerica.create({ data: datos });
}

export async function update(id: number, datos: Omit<CargaNumerica, "id">): Promise<CargaNumerica> {
  return prisma.cargaNumerica.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CargaNumerica> {
  return prisma.cargaNumerica.delete({ where: { id } });
}
