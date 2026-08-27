import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { CargaValorativa } from "../types/cargaValorativa.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * las dos entidades "padre" a las que pertenece.
 */
const cargaValorativaListadoInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaValorativaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * CargaValorativa no tiene hijos: coincide con el listado.
 */
const cargaValorativaDetalleInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaValorativaInclude;

export type CargaValorativaListado = Prisma.CargaValorativaGetPayload<{
  include: typeof cargaValorativaListadoInclude;
}>;

export type CargaValorativaDetalle = Prisma.CargaValorativaGetPayload<{
  include: typeof cargaValorativaDetalleInclude;
}>;

export async function getAll(): Promise<CargaValorativaListado[]> {
  return prisma.cargaValorativa.findMany({ include: cargaValorativaListadoInclude });
}

export async function getById(id: number): Promise<CargaValorativaDetalle | null> {
  return prisma.cargaValorativa.findUnique({
    where: { id },
    include: cargaValorativaDetalleInclude,
  });
}

export async function create(datos: Omit<CargaValorativa, "id">): Promise<CargaValorativa> {
  return prisma.cargaValorativa.create({ data: datos });
}

export async function update(id: number, datos: Omit<CargaValorativa, "id">): Promise<CargaValorativa> {
  return prisma.cargaValorativa.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CargaValorativa> {
  return prisma.cargaValorativa.delete({ where: { id } });
}
