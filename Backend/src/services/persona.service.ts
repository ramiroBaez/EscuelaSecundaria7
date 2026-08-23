import { prisma } from "../config/prisma";
import { Persona } from "../types/persona.types";

export async function getAll(): Promise<Persona[]> {
  return prisma.persona.findMany();
}

export async function getById(id: number): Promise<Persona | null> {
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
