import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import {
  ALCANCE_TOTAL,
  asegurarInscripcionEnAlcance,
  filtroCargaPorCursada,
  type Alcance,
} from "./alcance.service";
import { NoEncontradoError } from "../errors/app.error";
import { validarCarga } from "./cargaReglas.service";
import { recalcularRegularidad } from "./rendimiento.service";
import { CargaIntensificacion } from "../types/cargaIntensificacion.types";

/**
 * Relaciones cargadas en el listado y el detalle de CargaIntensificacion
 * (las dos entidades "padre" a las que pertenece).
 */
const cargaIntensificacionInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaIntensificacionInclude;

export type CargaIntensificacionListado = Prisma.CargaIntensificacionGetPayload<{
  include: typeof cargaIntensificacionInclude;
}>;

export type CargaIntensificacionDetalle = CargaIntensificacionListado;

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.cargaIntensificacion.findFirst({
    where: { id, ...filtroCargaPorCursada(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

export async function getAll(alcance: Alcance = ALCANCE_TOTAL): Promise<CargaIntensificacionListado[]> {
  return prisma.cargaIntensificacion.findMany({ where: filtroCargaPorCursada(alcance), include: cargaIntensificacionInclude });
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<CargaIntensificacionDetalle> {
  const dato = await prisma.cargaIntensificacion.findFirst({
    where: { id, ...filtroCargaPorCursada(alcance) },
    include: cargaIntensificacionInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(
  datos: Omit<CargaIntensificacion, "id">,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<CargaIntensificacion> {
  await asegurarInscripcionEnAlcance(datos.inscripcionId, alcance);
  await validarCarga(datos.inscripcionId, datos.periodoCargaId, "Intensificacion", { verificarVentana: true });
  const creada = await prisma.cargaIntensificacion.create({ data: datos });
  await recalcularRegularidad(datos.inscripcionId);
  return creada;
}

export async function update(
  id: number,
  datos: Partial<Omit<CargaIntensificacion, "id">>,
  alcance: Alcance = ALCANCE_TOTAL,
  { puedeCorregir = false }: { puedeCorregir?: boolean } = {},
): Promise<CargaIntensificacion> {
  await asegurarEnAlcance(id, alcance);
  if (datos.inscripcionId !== undefined) {
    await asegurarInscripcionEnAlcance(datos.inscripcionId, alcance);
  }
  const actual = await prisma.cargaIntensificacion.findUniqueOrThrow({ where: { id } });
  const inscripcionId = datos.inscripcionId ?? actual.inscripcionId;
  // Siempre se valida: el Docente edita solo con el período abierto; la conducción y el
  // Administrador pueden corregir fuera de término.
  await validarCarga(inscripcionId, datos.periodoCargaId ?? actual.periodoCargaId, "Intensificacion", {
    verificarVentana: !puedeCorregir,
  });
  const actualizada = await prisma.cargaIntensificacion.update({ where: { id }, data: datos });
  await recalcularRegularidad(inscripcionId);
  if (inscripcionId !== actual.inscripcionId) await recalcularRegularidad(actual.inscripcionId);
  return actualizada;
}

export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<CargaIntensificacion> {
  await asegurarEnAlcance(id, alcance);
  const eliminada = await prisma.cargaIntensificacion.delete({ where: { id } });
  await recalcularRegularidad(eliminada.inscripcionId);
  return eliminada;
}
