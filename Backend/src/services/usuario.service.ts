import { prisma } from "../config/prisma";
import { Usuario } from "../types/usuario.types";

export async function getAll(): Promise<Usuario[]> {
  return prisma.usuario.findMany();
}

export async function getById(id: number): Promise<Usuario | null> {
  return prisma.usuario.findUnique({ where: { id } });
}

export async function create(datos: Omit<Usuario, "id">): Promise<Usuario> {
  return prisma.usuario.create({ data: datos });
}

export async function update(id: number, datos: Omit<Usuario, "id">): Promise<Usuario> {
  return prisma.usuario.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Usuario> {
  return prisma.usuario.delete({ where: { id } });
}
