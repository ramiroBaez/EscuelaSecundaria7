import { prisma } from "../config/prisma";
import { Curso } from "../types/curso.types";

export async function getAll(): Promise<Curso[]> {
  return prisma.curso.findMany();
}

export async function getById(id: number): Promise<Curso | null> {
  return prisma.curso.findUnique({ where: { id } });
}

export async function create(datos: Omit<Curso, "id">): Promise<Curso> {
  return prisma.curso.create({ data: datos });
}

export async function update(id: number, datos: Omit<Curso, "id">): Promise<Curso> {
  return prisma.curso.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Curso> {
  return prisma.curso.delete({ where: { id } });
}
