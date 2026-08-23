import { prisma } from "../config/prisma";
import { Matricula } from "../types/matricula.types";

export async function getAll(): Promise<Matricula[]> {
  return prisma.matricula.findMany();
}

export async function getById(id: number): Promise<Matricula | null> {
  return prisma.matricula.findUnique({ where: { id } });
}

export async function create(datos: Omit<Matricula, "id">): Promise<Matricula> {
  return prisma.matricula.create({ data: datos });
}

export async function update(id: number, datos: Omit<Matricula, "id">): Promise<Matricula> {
  return prisma.matricula.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Matricula> {
  return prisma.matricula.delete({ where: { id } });
}
