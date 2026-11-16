import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError } from "../errors/app.error";
import { MesasDeExamen } from "../types/mesasDeExamen.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo las entidades "padre" a las que pertenece.
 */
const mesasDeExamenListadoInclude = {
  materia: true,
  personal: true,
  cicloLectivo: true,
} satisfies Prisma.MesasDeExamenInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padres + inscripciones a la mesa (1:N).
 */
const mesasDeExamenDetalleInclude = {
  materia: true,
  personal: true,
  cicloLectivo: true,
  inscripciones: true,
} satisfies Prisma.MesasDeExamenInclude;

export type MesasDeExamenListado = Prisma.MesasDeExamenGetPayload<{
  include: typeof mesasDeExamenListadoInclude;
}>;

export type MesasDeExamenDetalle = Prisma.MesasDeExamenGetPayload<{
  include: typeof mesasDeExamenDetalleInclude;
}>;

export async function getAll(): Promise<MesasDeExamenListado[]> {
  return prisma.mesasDeExamen.findMany({ include: mesasDeExamenListadoInclude });
}

export async function getById(id: number): Promise<MesasDeExamenDetalle> {
  const dato = await prisma.mesasDeExamen.findUnique({
    where: { id },
    include: mesasDeExamenDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/** RN-04: un docente no puede estar asignado a dos mesas en la misma fecha y hora. */
async function validarDocenteSinSuperposicion(
  personalId: number,
  fecha: string,
  hora: string,
  idActual?: number,
): Promise<void> {
  const superpuesta = await prisma.mesasDeExamen.findFirst({
    where: {
      personalId,
      fecha,
      hora,
      ...(idActual !== undefined ? { id: { not: idActual } } : {}),
    },
    select: { id: true },
  });

  if (superpuesta) {
    throw new ConflictoError("El docente ya tiene otra mesa de examen en esa fecha y hora");
  }
}

export async function create(datos: Omit<MesasDeExamen, "id">): Promise<MesasDeExamen> {
  await validarDocenteSinSuperposicion(datos.personalId, datos.fecha, datos.hora);
  return prisma.mesasDeExamen.create({ data: datos });
}

export async function update(id: number, datos: Partial<Omit<MesasDeExamen, "id">>): Promise<MesasDeExamen> {
  const actual = await prisma.mesasDeExamen.findUnique({ where: { id } });

  if (!actual) {
    throw new NoEncontradoError();
  }

  const personalId = datos.personalId ?? actual.personalId;
  const fecha = datos.fecha ?? actual.fecha;
  const hora = datos.hora ?? actual.hora;

  await validarDocenteSinSuperposicion(personalId, fecha, hora, id);

  if (datos.cupo !== undefined) {
    const inscriptos = await prisma.inscripcionMesa.count({ where: { mesaId: id } });
    if (datos.cupo < inscriptos) {
      throw new ConflictoError(
        `El cupo (${datos.cupo}) no puede ser menor a la cantidad de inscriptos (${inscriptos})`,
      );
    }
  }

  return prisma.mesasDeExamen.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<MesasDeExamen> {
  return prisma.mesasDeExamen.delete({ where: { id } });
}
