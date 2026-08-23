import { prisma } from "../config/prisma";
import { Domicilio } from "../types/domicilio.types";

export async function getAll(): Promise<Domicilio[]> {
  return prisma.domicilio.findMany();
}

export async function getById(id: number): Promise<Domicilio | null> {
  return prisma.domicilio.findUnique({ where: { id } });
}

export async function create(datos: Omit<Domicilio, "id">): Promise<Domicilio> {
  return prisma.domicilio.create({ data: datos });
}

export async function update(id: number, datos: Omit<Domicilio, "id">): Promise<Domicilio> {
  return prisma.domicilio.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Domicilio> {
  return prisma.domicilio.delete({ where: { id } });
}
