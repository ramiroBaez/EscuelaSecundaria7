import { prisma } from "../config/prisma";
import { Personal } from "../types/personal.types";

export async function getAll(): Promise<Personal[]> {
  return prisma.personal.findMany();
}

export async function getById(id: number): Promise<Personal | null> {
  return prisma.personal.findUnique({ where: { id } });
}

export async function create(datos: Omit<Personal, "id">): Promise<Personal> {
  return prisma.personal.create({ data: datos });
}

export async function update(id: number, datos: Omit<Personal, "id">): Promise<Personal> {
  return prisma.personal.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Personal> {
  return prisma.personal.delete({ where: { id } });
}
