import { prisma } from "../config/prisma";
import { CargaNumerica } from "../types/cargaNumerica.types";

export async function getAll(): Promise<CargaNumerica[]> {
  return prisma.cargaNumerica.findMany();
}

export async function getById(id: number): Promise<CargaNumerica | null> {
  return prisma.cargaNumerica.findUnique({ where: { id } });
}

export async function create(datos: Omit<CargaNumerica, "id">): Promise<CargaNumerica> {
  return prisma.cargaNumerica.create({ data: datos });
}

export async function update(id: number, datos: Omit<CargaNumerica, "id">): Promise<CargaNumerica> {
  return prisma.cargaNumerica.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CargaNumerica> {
  return prisma.cargaNumerica.delete({ where: { id } });
}
