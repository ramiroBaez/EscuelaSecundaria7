import { prisma } from "../config/prisma";
import { AsignacionHoraria } from "../types/asignacionHoraria.types";

export async function getAll(): Promise<AsignacionHoraria[]> {
  return prisma.asignacionHoraria.findMany();
}

export async function getById(id: number): Promise<AsignacionHoraria | null> {
  return prisma.asignacionHoraria.findUnique({ where: { id } });
}

export async function create(datos: Omit<AsignacionHoraria, "id">): Promise<AsignacionHoraria> {
  return prisma.asignacionHoraria.create({ data: datos });
}

export async function update(id: number, datos: Omit<AsignacionHoraria, "id">): Promise<AsignacionHoraria> {
  return prisma.asignacionHoraria.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<AsignacionHoraria> {
  return prisma.asignacionHoraria.delete({ where: { id } });
}
