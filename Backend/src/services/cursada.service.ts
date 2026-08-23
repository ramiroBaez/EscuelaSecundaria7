import { prisma } from "../config/prisma";
import { Cursada } from "../types/cursada.types";

export async function getAll(): Promise<Cursada[]> {
  return prisma.cursada.findMany();
}

export async function getById(id: number): Promise<Cursada | null> {
  return prisma.cursada.findUnique({ where: { id } });
}

export async function create(datos: Omit<Cursada, "id">): Promise<Cursada> {
  return prisma.cursada.create({ data: datos });
}

export async function update(id: number, datos: Omit<Cursada, "id">): Promise<Cursada> {
  return prisma.cursada.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Cursada> {
  return prisma.cursada.delete({ where: { id } });
}
