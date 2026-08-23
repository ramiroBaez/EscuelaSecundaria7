import { prisma } from "../config/prisma";
import { Aula } from "../types/aula.types";

export async function getAll(): Promise<Aula[]> {
  return prisma.aula.findMany();
}

export async function getById(id: number): Promise<Aula | null> {
  return prisma.aula.findUnique({ where: { id } });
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
