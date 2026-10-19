import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, filtroEstudiante, type Alcance } from "./alcance.service";
import { NoEncontradoError } from "../errors/app.error";
import { Domicilio } from "../types/domicilio.types";

/**
 * Relaciones cargadas en el LISTADO y en el DETALLE: los estudiantes que viven
 * en el domicilio (puede ser compartido entre hermanos).
 */
const domicilioInclude = {
  estudiantes: true,
} satisfies Prisma.DomicilioInclude;

export type DomicilioListado = Prisma.DomicilioGetPayload<{
  include: typeof domicilioInclude;
}>;

export type DomicilioDetalle = DomicilioListado;

/** Domicilios donde vive al menos un estudiante dentro del alcance. */
function filtroDomicilio(alcance: Alcance): Prisma.DomicilioWhereInput {
  return alcance.estudiantesDni === null ? {} : { estudiantes: { some: filtroEstudiante(alcance) } };
}

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.domicilio.findFirst({
    where: { id, ...filtroDomicilio(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

export async function getAll(alcance: Alcance = ALCANCE_TOTAL): Promise<DomicilioListado[]> {
  return prisma.domicilio.findMany({ where: filtroDomicilio(alcance), include: domicilioInclude });
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<DomicilioDetalle> {
  const dato = await prisma.domicilio.findFirst({
    where: { id, ...filtroDomicilio(alcance) },
    include: domicilioInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(datos: Omit<Domicilio, "id">): Promise<Domicilio> {
  return prisma.domicilio.create({ data: datos });
}

export async function update(
  id: number,
  datos: Partial<Omit<Domicilio, "id">>,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<Domicilio> {
  await asegurarEnAlcance(id, alcance);
  return prisma.domicilio.update({ where: { id }, data: datos });
}

/** Un domicilio con estudiantes no se puede borrar (FK Restrict desde Estudiante). */
export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Domicilio> {
  await asegurarEnAlcance(id, alcance);
  return prisma.domicilio.delete({ where: { id } });
}
