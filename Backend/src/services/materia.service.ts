import { prisma } from "../config/prisma";
import { Materia } from "../types/materia.types";

export async function getAll(): Promise<Materia[]> {
  return prisma.materia.findMany();
}

export async function getById(id: number): Promise<Materia | null> {
  return prisma.materia.findUnique({ where: { id } });
}

export async function create(datos: Omit<Materia, "id">): Promise<Materia> {
  return prisma.materia.create({ data: datos });
}

export async function update(id: number, datos: Omit<Materia, "id">): Promise<Materia> {
  return prisma.materia.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Materia> {
  return prisma.materia.delete({ where: { id } });
}
