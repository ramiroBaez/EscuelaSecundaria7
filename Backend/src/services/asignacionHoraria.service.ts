import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { AsignacionHoraria } from "../types/asignacionHoraria.types";
import {
  AsignacionHorariaCreate,
  AsignacionHorariaUpdate,
} from "../validations/asignacionHoraria.validation";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * padres + bloques horarios y cursos (para evitar N+1 en el cliente).
 */
const asignacionHorariaListadoInclude = {
  personal: true,
  titular: true,
  bloquesHorarios: true,
  cursos: true,
} satisfies Prisma.AsignacionHorariaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padres + listas de hijos (1:N y N:M).
 */
const asignacionHorariaDetalleInclude = {
  personal: true,
  titular: true,
  suplentes: true,
  bloquesHorarios: true,
  cursos: true,
} satisfies Prisma.AsignacionHorariaInclude;

export type AsignacionHorariaListado = Prisma.AsignacionHorariaGetPayload<{
  include: typeof asignacionHorariaListadoInclude;
}>;

export type AsignacionHorariaDetalle = Prisma.AsignacionHorariaGetPayload<{
  include: typeof asignacionHorariaDetalleInclude;
}>;

/** Estado completo de una asignación sobre el que se validan las reglas del dominio. */
type EstadoAsignacion = {
  id?: number;
  tipoCargo: AsignacionHoraria["tipoCargo"];
  fechaIni: string;
  fechaFin: string | null;
  titularId: number | null;
  bloqueHorarioIds: number[];
  cursoIds: number[];
};

/**
 * Reglas del dominio que dependen del tipo de cargo. Se validan sobre el estado
 * final (lo guardado + lo que llega en una edición parcial):
 * - Solo un Preceptor tiene cursos a cargo, y tiene al menos uno (1..*).
 * - Los bloques son opcionales para todos los cargos (0..*). Los de un
 *   Profesor tienen que ser de cursadas: de ahí sale qué dicta (curso + materia).
 * - Cada curso tiene a lo sumo un Preceptor vigente (0..1). Un suplente que
 *   cubre al titular no cuenta como un segundo preceptor.
 */
async function validarReglas(estado: EstadoAsignacion): Promise<void> {
  if (estado.fechaFin !== null && estado.fechaFin < estado.fechaIni) {
    throw new SolicitudInvalidaError("La fecha de fin no puede ser anterior a la fecha de inicio");
  }

  if (estado.id !== undefined && estado.titularId === estado.id) {
    throw new SolicitudInvalidaError("Una asignación no puede cubrirse a sí misma");
  }

  if (estado.tipoCargo === "Preceptor") {
    if (estado.cursoIds.length === 0) {
      throw new SolicitudInvalidaError("Un Preceptor debe tener al menos un curso a cargo");
    }
  } else if (estado.cursoIds.length > 0) {
    throw new SolicitudInvalidaError("Solo las asignaciones de Preceptor tienen cursos a cargo");
  }

  if (estado.tipoCargo === "Profesor" && estado.bloqueHorarioIds.length > 0) {
    const bloquesSinCursada = await prisma.bloqueHorario.count({
      where: { id: { in: estado.bloqueHorarioIds }, cursadaId: null },
    });
    if (bloquesSinCursada > 0) {
      throw new SolicitudInvalidaError("Los bloques horarios de un Profesor deben pertenecer a una cursada");
    }
  }

  if (estado.tipoCargo === "Preceptor") {
    // Otra asignación de Preceptor sobre alguno de estos cursos cuyo período se
    // superpone con este (las fechas son 'AAAA-MM-DD', se comparan como texto).
    const superpuesta = await prisma.asignacionHoraria.findFirst({
      where: {
        tipoCargo: "Preceptor",
        cursos: { some: { id: { in: estado.cursoIds } } },
        ...(estado.fechaFin !== null ? { fechaIni: { lte: estado.fechaFin } } : {}),
        OR: [{ fechaFin: null }, { fechaFin: { gte: estado.fechaIni } }],
        NOT: [
          ...(estado.id !== undefined ? [{ id: estado.id }, { titularId: estado.id }] : []),
          ...(estado.titularId !== null ? [{ id: estado.titularId }] : []),
        ],
      },
      select: { id: true },
    });
    if (superpuesta) {
      throw new ConflictoError("Alguno de los cursos ya tiene un Preceptor asignado en ese período");
    }
  }
}

const conectarIds = (ids: number[]) => ids.map((id) => ({ id }));

export async function getAll(): Promise<AsignacionHorariaListado[]> {
  return prisma.asignacionHoraria.findMany({ include: asignacionHorariaListadoInclude });
}

export async function getById(id: number): Promise<AsignacionHorariaDetalle> {
  const dato = await prisma.asignacionHoraria.findUnique({
    where: { id },
    include: asignacionHorariaDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(datos: AsignacionHorariaCreate): Promise<AsignacionHoraria> {
  const { bloqueHorarioIds = [], cursoIds = [], ...campos } = datos;

  await validarReglas({
    tipoCargo: campos.tipoCargo,
    fechaIni: campos.fechaIni,
    fechaFin: campos.fechaFin ?? null,
    titularId: campos.titularId ?? null,
    bloqueHorarioIds,
    cursoIds,
  });

  return prisma.asignacionHoraria.create({
    data: {
      ...campos,
      bloquesHorarios: { connect: conectarIds(bloqueHorarioIds) },
      cursos: { connect: conectarIds(cursoIds) },
    },
    include: asignacionHorariaListadoInclude,
  });
}

export async function update(id: number, datos: AsignacionHorariaUpdate): Promise<AsignacionHorariaListado> {
  const actual = await prisma.asignacionHoraria.findUnique({
    where: { id },
    include: { bloquesHorarios: { select: { id: true } }, cursos: { select: { id: true } } },
  });

  if (!actual) {
    throw new NoEncontradoError();
  }

  const { bloqueHorarioIds, cursoIds, ...campos } = datos;

  await validarReglas({
    id,
    tipoCargo: campos.tipoCargo ?? actual.tipoCargo,
    fechaIni: campos.fechaIni ?? actual.fechaIni,
    fechaFin: campos.fechaFin !== undefined ? campos.fechaFin : actual.fechaFin,
    titularId: campos.titularId !== undefined ? campos.titularId : actual.titularId,
    bloqueHorarioIds: bloqueHorarioIds ?? actual.bloquesHorarios.map((bloque) => bloque.id),
    cursoIds: cursoIds ?? actual.cursos.map((curso) => curso.id),
  });

  return prisma.asignacionHoraria.update({
    where: { id },
    data: {
      ...campos,
      ...(bloqueHorarioIds ? { bloquesHorarios: { set: conectarIds(bloqueHorarioIds) } } : {}),
      ...(cursoIds ? { cursos: { set: conectarIds(cursoIds) } } : {}),
    },
    include: asignacionHorariaListadoInclude,
  });
}

export async function remove(id: number): Promise<AsignacionHoraria> {
  return prisma.asignacionHoraria.delete({ where: { id } });
}
