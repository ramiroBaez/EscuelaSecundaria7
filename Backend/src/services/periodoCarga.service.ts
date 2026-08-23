import { prisma } from "../config/prisma";
import { PeriodoCarga } from "../types/periodoCarga.types";

export async function getAll(): Promise<PeriodoCarga[]> {
  return prisma.periodoCarga.findMany();
}

export async function getById(id: number): Promise<PeriodoCarga | null> {
  return prisma.periodoCarga.findUnique({ where: { id } });
}

export async function create(datos: Omit<PeriodoCarga, "id">): Promise<PeriodoCarga> {
  return prisma.periodoCarga.create({ data: datos });
}

export async function update(id: number, datos: Omit<PeriodoCarga, "id">): Promise<PeriodoCarga> {
  return prisma.periodoCarga.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<PeriodoCarga> {
  return prisma.periodoCarga.delete({ where: { id } });
}
