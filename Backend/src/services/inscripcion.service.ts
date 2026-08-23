import { prisma } from "../config/prisma";
import { Inscripcion } from "../types/inscripcion.types";

export async function getAll(): Promise<Inscripcion[]> {
  return prisma.inscripcion.findMany();
}

export async function getById(id: number): Promise<Inscripcion | null> {
  return prisma.inscripcion.findUnique({ where: { id } });
}

export async function create(datos: Omit<Inscripcion, "id">): Promise<Inscripcion> {
  return prisma.inscripcion.create({ data: datos });
}

export async function update(id: number, datos: Omit<Inscripcion, "id">): Promise<Inscripcion> {
  return prisma.inscripcion.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Inscripcion> {
  return prisma.inscripcion.delete({ where: { id } });
}
