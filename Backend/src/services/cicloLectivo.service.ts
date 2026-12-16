import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError } from "../errors/app.error";
import { CicloLectivo } from "../types/cicloLectivo.types";
import { clonarCursadas, resolverCicloOrigen, type Clonacion } from "./clonarCursadas.service";
import { recalcularEstadoDeTodos } from "./estadoEstudiante.service";

/**
 * CicloLectivo no pertenece a ninguna entidad "padre": el listado no requiere include.
 */
export type CicloLectivoListado = CicloLectivo;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * períodos de carga y mesas de examen. NO se incluyen las cursadas: el Docente y
 * el Preceptor tienen `ver` de ciclos lectivos y las verían todas.
 */
const cicloLectivoDetalleInclude = {
  periodosCarga: true,
  mesasDeExamen: true,
} satisfies Prisma.CicloLectivoInclude;

export type CicloLectivoDetalle = Prisma.CicloLectivoGetPayload<{
  include: typeof cicloLectivoDetalleInclude;
}>;

export async function getAll(): Promise<CicloLectivoListado[]> {
  return prisma.cicloLectivo.findMany();
}

export async function getById(id: number): Promise<CicloLectivoDetalle> {
  const dato = await prisma.cicloLectivo.findUnique({
    where: { id },
    include: cicloLectivoDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/**
 * A lo sumo un ciclo lectivo es el actual: al marcar uno como actual, los
 * demás dejan de serlo en la misma transacción.
 */
/**
 * Con `copiarCursadasAnteriores` se copian además las cursadas y horarios del ciclo
 * de origen, en la misma transacción: si algo falla no queda ni el ciclo nuevo.
 */
export async function create(
  datos: Omit<CicloLectivo, "id"> & { copiarCursadasAnteriores?: boolean; cicloOrigenId?: number },
): Promise<CicloLectivo & { clonacion?: Clonacion }> {
  const { copiarCursadasAnteriores, cicloOrigenId, ...campos } = datos;

  const creado = await prisma.$transaction(
    async (tx) => {
      // El origen se resuelve antes de escribir nada.
      const origenId = copiarCursadasAnteriores
        ? await resolverCicloOrigen(campos.fechaIni, cicloOrigenId, tx)
        : null;

      if (campos.actual) {
        await tx.cicloLectivo.updateMany({ where: { actual: true }, data: { actual: false } });
      }
      const ciclo = await tx.cicloLectivo.create({ data: campos });

      if (origenId === null) return ciclo;
      return { ...ciclo, clonacion: await clonarCursadas(origenId, ciclo.id, tx) };
    },
    { timeout: 30_000 },
  );
  // Al cambiar el ciclo actual se cierra el anterior: egresan, desertan o vuelven a Regular (RN-15).
  if (datos.actual) await recalcularEstadoDeTodos();
  return creado;
}

export async function update(id: number, datos: Partial<Omit<CicloLectivo, "id">>): Promise<CicloLectivo> {
  const actualizado = await prisma.$transaction(async (tx) => {
    if (datos.actual) {
      await tx.cicloLectivo.updateMany({ where: { actual: true, id: { not: id } }, data: { actual: false } });
    }
    return tx.cicloLectivo.update({ where: { id }, data: datos });
  });
  if (datos.actual !== undefined || datos.fechaIni || datos.fechaFin) await recalcularEstadoDeTodos();
  return actualizado;
}

/** PATCH /:id: el ciclo deja de ser el actual (sin borrarlo del historial). */
export async function desactivar(id: number): Promise<CicloLectivo> {
  const desactivado = await prisma.cicloLectivo.update({ where: { id }, data: { actual: false } });
  await recalcularEstadoDeTodos();
  return desactivado;
}

export async function remove(id: number): Promise<CicloLectivo> {
  const ciclo = await prisma.cicloLectivo.findUnique({ where: { id } });

  if (!ciclo) {
    throw new NoEncontradoError();
  }

  if (ciclo.actual) {
    throw new ConflictoError("No se puede eliminar el ciclo lectivo actual");
  }

  return prisma.cicloLectivo.delete({ where: { id } });
}
