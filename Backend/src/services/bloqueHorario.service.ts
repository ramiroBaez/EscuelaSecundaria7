import { prisma } from "../config/prisma";
import { BloqueHorario } from "../types/bloqueHorario.types";

export async function getAll(): Promise<BloqueHorario[]> {
  return prisma.bloqueHorario.findMany();
}

export async function getById(id: number): Promise<BloqueHorario | null> {
  return prisma.bloqueHorario.findUnique({ where: { id } });
}

export async function create(datos: Omit<BloqueHorario, "id">): Promise<BloqueHorario> {
  return prisma.bloqueHorario.create({ data: datos });
}

export async function update(id: number, datos: Omit<BloqueHorario, "id">): Promise<BloqueHorario> {
  return prisma.bloqueHorario.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<BloqueHorario> {
  return prisma.bloqueHorario.delete({ where: { id } });
}
