import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { PeriodoCarga } from "../types/periodoCarga.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const periodoCargaListadoInclude = {
  cicloLectivo: true,
} satisfies Prisma.PeriodoCargaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padre + listas de hijos (cargas numéricas, valorativas y de intensificación).
 */
const periodoCargaDetalleInclude = {
  cicloLectivo: true,
  cargasIntensificacion: true,
  cargasNumericas: true,
  cargasValorativas: true,
} satisfies Prisma.PeriodoCargaInclude;

export type PeriodoCargaListado = Prisma.PeriodoCargaGetPayload<{
  include: typeof periodoCargaListadoInclude;
}>;

export type PeriodoCargaDetalle = Prisma.PeriodoCargaGetPayload<{
  include: typeof periodoCargaDetalleInclude;
}>;

export async function getAll(): Promise<PeriodoCargaListado[]> {
  return prisma.periodoCarga.findMany({ include: periodoCargaListadoInclude });
}

export async function getById(id: number): Promise<PeriodoCargaDetalle> {
  const dato = await prisma.periodoCarga.findUnique({
    where: { id },
    include: periodoCargaDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/** Solo se rechaza la superposición entre períodos del mismo tipo dentro del mismo ciclo. */
async function validarSinSuperposicionMismoTipo(
  cicloLectivoId: number,
  tipo: PeriodoCarga["tipo"],
  fechaIni: string,
  fechaFin: string,
  idActual?: number,
): Promise<void> {
  if (fechaFin < fechaIni) {
    throw new SolicitudInvalidaError("La fecha de fin no puede ser anterior a la fecha de inicio");
  }

  const superpuesto = await prisma.periodoCarga.findFirst({
    where: {
      cicloLectivoId,
      tipo,
      fechaIni: { lte: fechaFin },
      fechaFin: { gte: fechaIni },
      ...(idActual !== undefined ? { id: { not: idActual } } : {}),
    },
    select: { id: true },
  });

  if (superpuesto) {
    throw new ConflictoError("Ya existe un período de carga del mismo tipo que se superpone en esas fechas");
  }
}

export async function create(datos: Omit<PeriodoCarga, "id">): Promise<PeriodoCarga> {
  await validarSinSuperposicionMismoTipo(datos.cicloLectivoId, datos.tipo, datos.fechaIni, datos.fechaFin);
  return prisma.periodoCarga.create({ data: datos });
}

export async function update(id: number, datos: Partial<Omit<PeriodoCarga, "id">>): Promise<PeriodoCarga> {
  const actual = await prisma.periodoCarga.findUnique({ where: { id } });

  if (!actual) {
    throw new NoEncontradoError();
  }

  await validarSinSuperposicionMismoTipo(
    datos.cicloLectivoId ?? actual.cicloLectivoId,
    datos.tipo ?? actual.tipo,
    datos.fechaIni ?? actual.fechaIni,
    datos.fechaFin ?? actual.fechaFin,
    id,
  );

  return prisma.periodoCarga.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<PeriodoCarga> {
  return prisma.periodoCarga.delete({ where: { id } });
}
