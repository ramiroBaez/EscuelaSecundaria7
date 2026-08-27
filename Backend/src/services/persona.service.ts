import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Persona } from "../types/persona.types";

/**
 * Persona no declara relaciones en el schema.prisma, por lo que
 * el listado y el detalle no llevan include. Los tipos se exportan
 * igualmente para mantener la convención [Entidad]Listado / [Entidad]Detalle.
 */
export type PersonaListado = Prisma.PersonaGetPayload<{}>;

export type PersonaDetalle = Prisma.PersonaGetPayload<{}>;

export async function getAll(): Promise<PersonaListado[]> {
  return prisma.persona.findMany();
}

export async function getById(id: number): Promise<PersonaDetalle | null> {
  return prisma.persona.findUnique({ where: { id } });
}

export async function create(datos: Omit<Persona, "id">): Promise<Persona> {
  return prisma.persona.create({ data: datos });
}

export async function update(id: number, datos: Omit<Persona, "id">): Promise<Persona> {
  return prisma.persona.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Persona> {
  return prisma.persona.delete({ where: { id } });
}
