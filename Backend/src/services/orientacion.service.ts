import { prisma } from "../config/prisma";
import { Orientacion } from "../types/orientacion.types";

export async function getAll(): Promise<Orientacion[]> {
  return prisma.orientacion.findMany();
}

export async function getById(id: number): Promise<Orientacion | null> {
  return prisma.orientacion.findUnique({ where: { id } });
}

export async function create(datos: Omit<Orientacion, "id">): Promise<Orientacion> {
  return prisma.orientacion.create({ data: datos });
}

export async function update(id: number, datos: Omit<Orientacion, "id">): Promise<Orientacion> {
  return prisma.orientacion.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Orientacion> {
  return prisma.orientacion.delete({ where: { id } });
}
