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
import { CargaValorativa } from "../types/cargaValorativa.types";

/**
 * Relaciones cargadas en el listado y el detalle de CargaValorativa
 * (las dos entidades "padre" a las que pertenece).
 */
const cargaValorativaInclude = {
  inscripcion: true,
  periodoCarga: true,
} satisfies Prisma.CargaValorativaInclude;

export type CargaValorativaListado = Prisma.CargaValorativaGetPayload<{
  include: typeof cargaValorativaInclude;
}>;

export type CargaValorativaDetalle = CargaValorativaListado;

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.cargaValorativa.findFirst({
    where: { id, ...filtroCargaPorCursada(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

export async function getAll(alcance: Alcance = ALCANCE_TOTAL): Promise<CargaValorativaListado[]> {
  return prisma.cargaValorativa.findMany({ where: filtroCargaPorCursada(alcance), include: cargaValorativaInclude });
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<CargaValorativaDetalle> {
  const dato = await prisma.cargaValorativa.findFirst({
    where: { id, ...filtroCargaPorCursada(alcance) },
    include: cargaValorativaInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(
  datos: Omit<CargaValorativa, "id">,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<CargaValorativa> {
  await asegurarInscripcionEnAlcance(datos.inscripcionId, alcance);
  await validarCarga(datos.inscripcionId, datos.periodoCargaId, "Valorativa", { verificarVentana: true, inasistencias: datos.inasistencias });
  const creada = await prisma.cargaValorativa.create({ data: datos });
  await recalcularRegularidad(datos.inscripcionId);
  return creada;
}

export async function update(
  id: number,
  datos: Partial<Omit<CargaValorativa, "id">>,
  alcance: Alcance = ALCANCE_TOTAL,
  { puedeCorregir = false }: { puedeCorregir?: boolean } = {},
): Promise<CargaValorativa> {
  await asegurarEnAlcance(id, alcance);
  if (datos.inscripcionId !== undefined) {
    await asegurarInscripcionEnAlcance(datos.inscripcionId, alcance);
  }
  const actual = await prisma.cargaValorativa.findUniqueOrThrow({ where: { id } });
  const inscripcionId = datos.inscripcionId ?? actual.inscripcionId;
  // Siempre se valida: el Docente edita solo con el período abierto; la conducción y el
  // Administrador pueden corregir fuera de término.
  await validarCarga(inscripcionId, datos.periodoCargaId ?? actual.periodoCargaId, "Valorativa", {
    verificarVentana: !puedeCorregir,
    inasistencias: datos.inasistencias !== undefined ? datos.inasistencias : actual.inasistencias,
  });
  const actualizada = await prisma.cargaValorativa.update({ where: { id }, data: datos });
  await recalcularRegularidad(inscripcionId);
  if (inscripcionId !== actual.inscripcionId) await recalcularRegularidad(actual.inscripcionId);
  return actualizada;
}

export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<CargaValorativa> {
  await asegurarEnAlcance(id, alcance);
  const eliminada = await prisma.cargaValorativa.delete({ where: { id } });
  await recalcularRegularidad(eliminada.inscripcionId);
  return eliminada;
}
