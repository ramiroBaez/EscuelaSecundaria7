import { prisma } from "../config/prisma";
import { Rol } from "../types/rol.types";

export async function getAll(): Promise<Rol[]> {
  return prisma.rol.findMany();
}

export async function getById(id: number): Promise<Rol | null> {
  return prisma.rol.findUnique({ where: { id } });
}

export async function create(datos: Omit<Rol, "id">): Promise<Rol> {
  return prisma.rol.create({ data: datos });
}

export async function update(id: number, datos: Omit<Rol, "id">): Promise<Rol> {
  return prisma.rol.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Rol> {
  return prisma.rol.delete({ where: { id } });
}
