import { prisma } from "../config/prisma";
import { Estudiante } from "../types/estudiante.types";

export async function getAll(): Promise<Estudiante[]> {
  return prisma.estudiante.findMany();
}

export async function getById(id: number): Promise<Estudiante | null> {
  return prisma.estudiante.findUnique({ where: { id } });
}

export async function create(datos: Omit<Estudiante, "id">): Promise<Estudiante> {
  return prisma.estudiante.create({ data: datos });
}

export async function update(id: number, datos: Omit<Estudiante, "id">): Promise<Estudiante> {
  return prisma.estudiante.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Estudiante> {
  return prisma.estudiante.delete({ where: { id } });
}
