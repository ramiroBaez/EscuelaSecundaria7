import { prisma } from "../config/prisma";
import { ContactoEmergencia } from "../types/contactoEmergencia.types";

export async function getAll(): Promise<ContactoEmergencia[]> {
  return prisma.contactoEmergencia.findMany();
}

export async function getById(id: number): Promise<ContactoEmergencia | null> {
  return prisma.contactoEmergencia.findUnique({ where: { id } });
}

export async function create(datos: Omit<ContactoEmergencia, "id">): Promise<ContactoEmergencia> {
  return prisma.contactoEmergencia.create({ data: datos });
}

export async function update(id: number, datos: Omit<ContactoEmergencia, "id">): Promise<ContactoEmergencia> {
  return prisma.contactoEmergencia.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<ContactoEmergencia> {
  return prisma.contactoEmergencia.delete({ where: { id } });
}
