import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, filtroInscripcionPorCursada, type Alcance } from "./alcance.service";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { Inscripcion } from "../types/inscripcion.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo las entidades "padre" a las que pertenece
 * (cursadaIntensificacion es opcional).
 */
const inscripcionListadoInclude = {
  estudiante: true,
  cursada: true,
  cursadaIntensificacion: true,
} satisfies Prisma.InscripcionInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padres + listas de hijos (cargas numéricas, valorativas y de intensificación).
 */
const inscripcionDetalleInclude = {
  estudiante: true,
  cursada: true,
  cursadaIntensificacion: true,
  cargasIntensificacion: true,
  cargasNumericas: true,
  cargasValorativas: true,
} satisfies Prisma.InscripcionInclude;

export type InscripcionListado = Prisma.InscripcionGetPayload<{
  include: typeof inscripcionListadoInclude;
}>;

export type InscripcionDetalle = Prisma.InscripcionGetPayload<{
  include: typeof inscripcionDetalleInclude;
}>;

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.inscripcion.findFirst({
    where: { id, ...filtroInscripcionPorCursada(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

export async function getAll(alcance: Alcance = ALCANCE_TOTAL): Promise<InscripcionListado[]> {
  return prisma.inscripcion.findMany({ where: filtroInscripcionPorCursada(alcance), include: inscripcionListadoInclude });
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<InscripcionDetalle> {
  const dato = await prisma.inscripcion.findFirst({
    where: { id, ...filtroInscripcionPorCursada(alcance) },
    include: inscripcionDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/**
 * `Intensifica` si y solo si tiene cursada de intensificación, y distinta de la
 * cursada de la inscripción (se intensifica en otra cursada, no en la misma).
 */
function validarIntensificacion(estado: {
  tipo: Inscripcion["tipo"];
  cursadaId: number;
  cursadaIntensificacionId: number | null | undefined;
}): void {
  const intensificacionId = estado.cursadaIntensificacionId ?? null;

  if (estado.tipo === "Intensifica") {
    if (intensificacionId === null) {
      throw new SolicitudInvalidaError("Una inscripción de tipo Intensifica requiere la cursada de intensificación");
    }
    if (intensificacionId === estado.cursadaId) {
      throw new SolicitudInvalidaError("La cursada de intensificación debe ser distinta de la cursada");
    }
  } else if (intensificacionId !== null) {
    throw new SolicitudInvalidaError("Solo las inscripciones de tipo Intensifica llevan cursada de intensificación");
  }
}

/**
 * Al inscribir: el estudiante está activo, no es Egresado ni Desertor y está
 * matriculado en el ciclo lectivo de la cursada (la de intensificación, si es una).
 */
async function validarEstudianteMatriculado(
  datos: Omit<Inscripcion, "id">,
): Promise<void> {
  const [estudiante, cursada] = await Promise.all([
    prisma.estudiante.findUnique({ where: { dni: datos.estudianteDni } }),
    prisma.cursada.findUnique({
      where: { id: datos.tipo === "Intensifica" && datos.cursadaIntensificacionId ? datos.cursadaIntensificacionId : datos.cursadaId },
    }),
  ]);

  if (!estudiante) {
    throw new SolicitudInvalidaError("El estudiante no existe");
  }

  if (!cursada) {
    throw new SolicitudInvalidaError("La cursada no existe");
  }

  if (!estudiante.activo || estudiante.estado === "Egresado" || estudiante.estado === "Desertor") {
    throw new ConflictoError("El estudiante no está activo: no se lo puede inscribir a una cursada");
  }

  const matricula = await prisma.matricula.findFirst({
    where: { estudianteDni: datos.estudianteDni, cicloLectivoId: cursada.cicloLectivoId },
    select: { id: true },
  });

  if (!matricula) {
    throw new ConflictoError("El estudiante no está matriculado en el ciclo lectivo de la cursada");
  }
}

export async function create(datos: Omit<Inscripcion, "id">): Promise<Inscripcion> {
  validarIntensificacion(datos);
  await validarEstudianteMatriculado(datos);
  return prisma.inscripcion.create({ data: datos });
}

export async function update(
  id: number,
  datos: Partial<Omit<Inscripcion, "id">>,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);

  const actual = await prisma.inscripcion.findUniqueOrThrow({ where: { id } });
  validarIntensificacion({
    tipo: datos.tipo ?? actual.tipo,
    cursadaId: datos.cursadaId ?? actual.cursadaId,
    cursadaIntensificacionId:
      datos.cursadaIntensificacionId !== undefined
        ? datos.cursadaIntensificacionId
        : actual.cursadaIntensificacionId,
  });

  return prisma.inscripcion.update({ where: { id }, data: datos });
}

/** Actualiza solo la nota final. Para el Docente aplica su alcance (404 si no es de sus cursadas). */
export async function actualizarNotaFinal(
  id: number,
  notaFinal: number | null,
  alcance: Alcance = ALCANCE_TOTAL,
  estado?: Inscripcion["estado"],
): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);
  return prisma.inscripcion.update({ where: { id }, data: { notaFinal, ...(estado ? { estado } : {}) } });
}

export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);
  return prisma.inscripcion.delete({ where: { id } });
}
