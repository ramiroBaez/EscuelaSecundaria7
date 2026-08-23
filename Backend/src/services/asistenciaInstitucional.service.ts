import { prisma } from "../config/prisma";
import { AsistenciaInstitucional } from "../types/asistenciaInstitucional.types";

export async function getAll(): Promise<AsistenciaInstitucional[]> {
  return prisma.asistenciaInstitucional.findMany();
}

export async function getById(id: number): Promise<AsistenciaInstitucional | null> {
  return prisma.asistenciaInstitucional.findUnique({ where: { id } });
}

export async function create(datos: Omit<AsistenciaInstitucional, "id">): Promise<AsistenciaInstitucional> {
  return prisma.asistenciaInstitucional.create({ data: datos });
}

export async function update(id: number, datos: Omit<AsistenciaInstitucional, "id">): Promise<AsistenciaInstitucional> {
  return prisma.asistenciaInstitucional.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<AsistenciaInstitucional> {
  return prisma.asistenciaInstitucional.delete({ where: { id } });
}
