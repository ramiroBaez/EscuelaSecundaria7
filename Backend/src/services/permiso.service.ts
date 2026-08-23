import { prisma } from "../config/prisma";
import { Permiso } from "../types/permiso.types";

export async function getAll(): Promise<Permiso[]> {
  return prisma.permiso.findMany();
}

export async function getById(id: number): Promise<Permiso | null> {
  return prisma.permiso.findUnique({ where: { id } });
}

export async function create(datos: Omit<Permiso, "id">): Promise<Permiso> {
  return prisma.permiso.create({ data: datos });
}

export async function update(id: number, datos: Omit<Permiso, "id">): Promise<Permiso> {
  return prisma.permiso.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Permiso> {
  return prisma.permiso.delete({ where: { id } });
}
