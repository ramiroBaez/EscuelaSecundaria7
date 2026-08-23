import { prisma } from "../config/prisma";
import { MesasDeExamen } from "../types/mesasDeExamen.types";

export async function getAll(): Promise<MesasDeExamen[]> {
  return prisma.mesasDeExamen.findMany();
}

export async function getById(id: number): Promise<MesasDeExamen | null> {
  return prisma.mesasDeExamen.findUnique({ where: { id } });
}

export async function create(datos: Omit<MesasDeExamen, "id">): Promise<MesasDeExamen> {
  return prisma.mesasDeExamen.create({ data: datos });
}

export async function update(id: number, datos: Omit<MesasDeExamen, "id">): Promise<MesasDeExamen> {
  return prisma.mesasDeExamen.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<MesasDeExamen> {
  return prisma.mesasDeExamen.delete({ where: { id } });
}
