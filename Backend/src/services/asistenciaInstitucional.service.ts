import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import {
  ALCANCE_TOTAL,
  asegurarEstudianteEnAlcance,
  filtroEstudianteDni,
  type Alcance,
} from "./alcance.service";
import { NoEncontradoError } from "../errors/app.error";
import { AsistenciaInstitucional } from "../types/asistenciaInstitucional.types";
import { recalcularEstado } from "./estadoEstudiante.service";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const asistenciaInstitucionalListadoInclude = {
  estudiante: true,
} satisfies Prisma.AsistenciaInstitucionalInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * AsistenciaInstitucional no tiene hijos: coincide con el listado.
 */
const asistenciaInstitucionalDetalleInclude = {
  estudiante: true,
} satisfies Prisma.AsistenciaInstitucionalInclude;

export type AsistenciaInstitucionalListado = Prisma.AsistenciaInstitucionalGetPayload<{
  include: typeof asistenciaInstitucionalListadoInclude;
}>;

export type AsistenciaInstitucionalDetalle = Prisma.AsistenciaInstitucionalGetPayload<{
  include: typeof asistenciaInstitucionalDetalleInclude;
}>;

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.asistenciaInstitucional.findFirst({
    where: { id, ...filtroEstudianteDni(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

export async function getAll(alcance: Alcance = ALCANCE_TOTAL): Promise<AsistenciaInstitucionalListado[]> {
  return prisma.asistenciaInstitucional.findMany({ where: filtroEstudianteDni(alcance), include: asistenciaInstitucionalListadoInclude });
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<AsistenciaInstitucionalDetalle> {
  const dato = await prisma.asistenciaInstitucional.findFirst({
    where: { id, ...filtroEstudianteDni(alcance) },
    include: asistenciaInstitucionalDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(
  datos: Omit<AsistenciaInstitucional, "id">,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<AsistenciaInstitucional> {
  asegurarEstudianteEnAlcance(datos.estudianteDni, alcance);
  const creada = await prisma.asistenciaInstitucional.create({ data: datos });
  // Más de 28 faltas en el ciclo dejan al estudiante Libre (RN-15).
  await recalcularEstado(creada.estudianteDni);
  return creada;
}

export async function update(
  id: number,
  datos: Partial<Omit<AsistenciaInstitucional, "id">>,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<AsistenciaInstitucional> {
  await asegurarEnAlcance(id, alcance);
  if (datos.estudianteDni !== undefined) {
    asegurarEstudianteEnAlcance(datos.estudianteDni, alcance);
  }
  const anterior = await prisma.asistenciaInstitucional.findUnique({ where: { id }, select: { estudianteDni: true } });
  const actualizada = await prisma.asistenciaInstitucional.update({ where: { id }, data: datos });
  await recalcularEstado(actualizada.estudianteDni);
  if (anterior && anterior.estudianteDni !== actualizada.estudianteDni) await recalcularEstado(anterior.estudianteDni);
  return actualizada;
}

export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<AsistenciaInstitucional> {
  await asegurarEnAlcance(id, alcance);
  const eliminada = await prisma.asistenciaInstitucional.delete({ where: { id } });
  await recalcularEstado(eliminada.estudianteDni);
  return eliminada;
}
