import { prisma } from "../config/prisma";
import { CargaIntensificacion } from "../types/cargaIntensificacion.types";

export async function getAll(): Promise<CargaIntensificacion[]> {
  return prisma.cargaIntensificacion.findMany();
}

export async function getById(id: number): Promise<CargaIntensificacion | null> {
  return prisma.cargaIntensificacion.findUnique({ where: { id } });
}

export async function create(datos: Omit<CargaIntensificacion, "id">): Promise<CargaIntensificacion> {
  return prisma.cargaIntensificacion.create({ data: datos });
}

export async function update(id: number, datos: Omit<CargaIntensificacion, "id">): Promise<CargaIntensificacion> {
  return prisma.cargaIntensificacion.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CargaIntensificacion> {
  return prisma.cargaIntensificacion.delete({ where: { id } });
}
