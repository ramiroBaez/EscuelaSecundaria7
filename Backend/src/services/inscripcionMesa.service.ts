import { prisma } from "../config/prisma";
import { InscripcionMesa } from "../types/inscripcionMesa.types";

export async function getAll(): Promise<InscripcionMesa[]> {
  return prisma.inscripcionMesa.findMany();
}

export async function getById(id: number): Promise<InscripcionMesa | null> {
  return prisma.inscripcionMesa.findUnique({ where: { id } });
}

export async function create(datos: Omit<InscripcionMesa, "id">): Promise<InscripcionMesa> {
  return prisma.inscripcionMesa.create({ data: datos });
}

export async function update(id: number, datos: Omit<InscripcionMesa, "id">): Promise<InscripcionMesa> {
  return prisma.inscripcionMesa.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<InscripcionMesa> {
  return prisma.inscripcionMesa.delete({ where: { id } });
}
