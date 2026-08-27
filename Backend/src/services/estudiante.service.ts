import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Estudiante } from "../types/estudiante.types";

/**
 * Estudiante no pertenece a ninguna entidad "padre": el listado no requiere include.
 */
export type EstudianteListado = Estudiante;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * todas las listas de hijos (1:N).
 */
const estudianteDetalleInclude = {
  asistencias: true,
  contactosEmergencia: true,
  domicilios: true,
  inscripciones: true,
  inscripcionesMesa: true,
  matriculas: true,
} satisfies Prisma.EstudianteInclude;

export type EstudianteDetalle = Prisma.EstudianteGetPayload<{
  include: typeof estudianteDetalleInclude;
}>;

export async function getAll(): Promise<EstudianteListado[]> {
  return prisma.estudiante.findMany();
}

export async function getById(id: number): Promise<EstudianteDetalle | null> {
  return prisma.estudiante.findUnique({
    where: { id },
    include: estudianteDetalleInclude,
  });
}

export async function create(datos: Omit<Estudiante, "id">): Promise<Estudiante> {
  return prisma.estudiante.create({ data: datos });
}

export async function update(id: number, datos: Omit<Estudiante, "id">): Promise<Estudiante> {
  return prisma.estudiante.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Estudiante> {
  return prisma.estudiante.delete({ where: { id } });
}
