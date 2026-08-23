import { prisma } from "../config/prisma";
import { CicloLectivo } from "../types/cicloLectivo.types";

export async function getAll(): Promise<CicloLectivo[]> {
  return prisma.cicloLectivo.findMany();
}

export async function getById(id: number): Promise<CicloLectivo | null> {
  return prisma.cicloLectivo.findUnique({ where: { id } });
}

export async function create(datos: Omit<CicloLectivo, "id">): Promise<CicloLectivo> {
  return prisma.cicloLectivo.create({ data: datos });
}

export async function update(id: number, datos: Omit<CicloLectivo, "id">): Promise<CicloLectivo> {
  return prisma.cicloLectivo.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CicloLectivo> {
  return prisma.cicloLectivo.delete({ where: { id } });
}
