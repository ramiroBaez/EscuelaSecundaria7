import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { InscripcionMesa } from "../types/inscripcionMesa.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * las dos entidades "padre" a las que pertenece.
 */
const inscripcionMesaListadoInclude = {
  mesa: true,
  estudiante: true,
} satisfies Prisma.InscripcionMesaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * InscripcionMesa no tiene hijos: coincide con el listado.
 */
const inscripcionMesaDetalleInclude = {
  mesa: true,
  estudiante: true,
} satisfies Prisma.InscripcionMesaInclude;

export type InscripcionMesaListado = Prisma.InscripcionMesaGetPayload<{
  include: typeof inscripcionMesaListadoInclude;
}>;

export type InscripcionMesaDetalle = Prisma.InscripcionMesaGetPayload<{
  include: typeof inscripcionMesaDetalleInclude;
}>;

export async function getAll(): Promise<InscripcionMesaListado[]> {
  return prisma.inscripcionMesa.findMany({ include: inscripcionMesaListadoInclude });
}

export async function getById(id: number): Promise<InscripcionMesaDetalle> {
  const dato = await prisma.inscripcionMesa.findUnique({
    where: { id },
    include: inscripcionMesaDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/** La nota se carga solo si el estudiante asistió. */
function validarNota(asistio: boolean, nota: number | null | undefined): void {
  if (!asistio && nota !== null && nota !== undefined) {
    throw new SolicitudInvalidaError("No se puede cargar una nota si el estudiante no asistió");
  }
}

/** Reglas de la mesa: la inscripción es hasta la fecha de la mesa y hay cupo (si cambia de mesa). */
async function validarMesa(
  mesaId: number,
  fechaInscripcion: string,
  { verificarCupo, idActual }: { verificarCupo: boolean; idActual?: number },
): Promise<void> {
  const mesa = await prisma.mesasDeExamen.findUnique({ where: { id: mesaId } });

  if (!mesa) {
    throw new SolicitudInvalidaError("La mesa de examen no existe");
  }

  if (fechaInscripcion > mesa.fecha) {
    throw new SolicitudInvalidaError("La fecha de inscripción no puede ser posterior a la fecha de la mesa");
  }

  if (verificarCupo) {
    const inscriptos = await prisma.inscripcionMesa.count({
      where: { mesaId, ...(idActual !== undefined ? { id: { not: idActual } } : {}) },
    });
    if (inscriptos >= mesa.cupo) {
      throw new ConflictoError("La mesa de examen no tiene cupo disponible");
    }
  }
}

export async function create(datos: Omit<InscripcionMesa, "id">): Promise<InscripcionMesa> {
  validarNota(datos.asistio, datos.nota);
  await validarMesa(datos.mesaId, datos.fechaInscripcion, { verificarCupo: true });
  return prisma.inscripcionMesa.create({ data: datos });
}

export async function update(
  id: number,
  datos: Partial<Omit<InscripcionMesa, "id">>,
): Promise<InscripcionMesa> {
  const actual = await prisma.inscripcionMesa.findUnique({ where: { id } });

  if (!actual) {
    throw new NoEncontradoError();
  }

  const mesaId = datos.mesaId ?? actual.mesaId;
  validarNota(datos.asistio ?? actual.asistio, datos.nota !== undefined ? datos.nota : actual.nota);
  await validarMesa(mesaId, datos.fechaInscripcion ?? actual.fechaInscripcion, {
    verificarCupo: mesaId !== actual.mesaId,
    idActual: id,
  });

  return prisma.inscripcionMesa.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<InscripcionMesa> {
  return prisma.inscripcionMesa.delete({ where: { id } });
}
