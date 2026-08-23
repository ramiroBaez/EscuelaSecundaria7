import { prisma } from "../config/prisma";
import { CargaValorativa } from "../types/cargaValorativa.types";

export async function getAll(): Promise<CargaValorativa[]> {
  return prisma.cargaValorativa.findMany();
}

export async function getById(id: number): Promise<CargaValorativa | null> {
  return prisma.cargaValorativa.findUnique({ where: { id } });
}

export async function create(datos: Omit<CargaValorativa, "id">): Promise<CargaValorativa> {
  return prisma.cargaValorativa.create({ data: datos });
}

export async function update(id: number, datos: Omit<CargaValorativa, "id">): Promise<CargaValorativa> {
  return prisma.cargaValorativa.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<CargaValorativa> {
  return prisma.cargaValorativa.delete({ where: { id } });
}
