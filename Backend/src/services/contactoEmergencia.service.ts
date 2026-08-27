import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ContactoEmergencia } from "../types/contactoEmergencia.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const contactoEmergenciaListadoInclude = {
  estudiante: true,
} satisfies Prisma.ContactoEmergenciaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * ContactoEmergencia no tiene hijos: coincide con el listado.
 */
const contactoEmergenciaDetalleInclude = {
  estudiante: true,
} satisfies Prisma.ContactoEmergenciaInclude;

export type ContactoEmergenciaListado = Prisma.ContactoEmergenciaGetPayload<{
  include: typeof contactoEmergenciaListadoInclude;
}>;

export type ContactoEmergenciaDetalle = Prisma.ContactoEmergenciaGetPayload<{
  include: typeof contactoEmergenciaDetalleInclude;
}>;

export async function getAll(): Promise<ContactoEmergenciaListado[]> {
  return prisma.contactoEmergencia.findMany({
    include: contactoEmergenciaListadoInclude,
  });
}

export async function getById(id: number): Promise<ContactoEmergenciaDetalle | null> {
  return prisma.contactoEmergencia.findUnique({
    where: { id },
    include: contactoEmergenciaDetalleInclude,
  });
}

export async function create(datos: Omit<ContactoEmergencia, "id">): Promise<ContactoEmergencia> {
  return prisma.contactoEmergencia.create({ data: datos });
}

export async function update(id: number, datos: Omit<ContactoEmergencia, "id">): Promise<ContactoEmergencia> {
  return prisma.contactoEmergencia.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<ContactoEmergencia> {
  return prisma.contactoEmergencia.delete({ where: { id } });
}
