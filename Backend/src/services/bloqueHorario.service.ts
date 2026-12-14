import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { hoyISO } from "../utils/fechas";
import { NoEncontradoError } from "../errors/app.error";
import { BloqueHorario } from "../types/bloqueHorario.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece (cursada es opcional).
 */
const bloqueHorarioListadoInclude = {
  cursada: true,
} satisfies Prisma.BloqueHorarioInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padre + asignaciones horarias (N:M).
 */
const bloqueHorarioDetalleInclude = {
  cursada: true,
  asignaciones: true,
} satisfies Prisma.BloqueHorarioInclude;

export type BloqueHorarioListado = Prisma.BloqueHorarioGetPayload<{
  include: typeof bloqueHorarioListadoInclude;
}>;

export type BloqueHorarioDetalle = Prisma.BloqueHorarioGetPayload<{
  include: typeof bloqueHorarioDetalleInclude;
}>;

export async function getAll(): Promise<BloqueHorarioListado[]> {
  return prisma.bloqueHorario.findMany({ include: bloqueHorarioListadoInclude });
}

export async function getById(id: number): Promise<BloqueHorarioDetalle> {
  const dato = await prisma.bloqueHorario.findUnique({
    where: { id },
    include: bloqueHorarioDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/**
 * El Profesor está vinculado a una cursada solo a través de sus bloques: un bloque
 * nuevo se suma a las asignaciones sin terminar que ya dictan esa cursada, para que
 * al cambiar un horario no la pierda.
 */
export async function create(datos: Omit<BloqueHorario, "id">): Promise<BloqueHorario> {
  const asignaciones = datos.cursadaId
    ? await prisma.asignacionHoraria.findMany({
        where: {
          tipoCargo: "Profesor",
          OR: [{ fechaFin: null }, { fechaFin: { gte: hoyISO() } }],
          bloquesHorarios: { some: { cursadaId: datos.cursadaId } },
        },
        select: { id: true },
      })
    : [];

  return prisma.bloqueHorario.create({
    data: asignaciones.length > 0 ? { ...datos, asignaciones: { connect: asignaciones } } : datos,
  });
}

export async function update(id: number, datos: Omit<BloqueHorario, "id">): Promise<BloqueHorario> {
  return prisma.bloqueHorario.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<BloqueHorario> {
  return prisma.bloqueHorario.delete({ where: { id } });
}
