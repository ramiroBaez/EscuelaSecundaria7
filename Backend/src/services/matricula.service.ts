import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, filtroCurso, filtroEstudianteDni, type Alcance } from "./alcance.service";
import { NoEncontradoError } from "../errors/app.error";
import { Matricula } from "../types/matricula.types";
import { hoyISO } from "../utils/fechas";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * las entidades "padre" a las que pertenece.
 */
const matriculaListadoInclude = {
  estudiante: true,
  curso: true,
  cicloLectivo: true,
} satisfies Prisma.MatriculaInclude;

/**
 * Relaciones cargadas en el DETALLE (getById).
 * Matricula no tiene hijos: coincide con el listado.
 */
const matriculaDetalleInclude = {
  estudiante: true,
  curso: true,
  cicloLectivo: true,
} satisfies Prisma.MatriculaInclude;

export type MatriculaListado = Prisma.MatriculaGetPayload<{
  include: typeof matriculaListadoInclude;
}>;

export type MatriculaDetalle = Prisma.MatriculaGetPayload<{
  include: typeof matriculaDetalleInclude;
}>;

/**
 * Una matrícula se ve si es de un curso del alcance, de un estudiante del alcance
 * y del ciclo lectivo actual (el Preceptor no consulta matrículas históricas).
 */
function filtroMatricula(alcance: Alcance) {
  return alcance.cursosIds === null
    ? {}
    : { ...filtroCurso(alcance), ...filtroEstudianteDni(alcance), cicloLectivo: { actual: true } };
}

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.matricula.findFirst({
    where: { id, ...filtroMatricula(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

export async function getAll(alcance: Alcance = ALCANCE_TOTAL): Promise<MatriculaListado[]> {
  return prisma.matricula.findMany({ where: filtroMatricula(alcance), include: matriculaListadoInclude });
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<MatriculaDetalle> {
  const dato = await prisma.matricula.findFirst({
    where: { id, ...filtroMatricula(alcance) },
    include: matriculaDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

export async function create(datos: Omit<Matricula, "id">): Promise<Matricula> {
  return prisma.matricula.create({ data: datos });
}

export async function update(
  id: number,
  datos: Partial<Omit<Matricula, "id">>,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<Matricula> {
  await asegurarEnAlcance(id, alcance);
  return prisma.matricula.update({ where: { id }, data: datos });
}

export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Matricula> {
  await asegurarEnAlcance(id, alcance);
  return prisma.matricula.delete({ where: { id } });
}

/**
 * Mantiene la matrícula del ciclo actual de un estudiante (RN-14): el curso base es el más
 * alto (mayor nivel) entre las cursadas del ciclo a las que está inscripto (sin contar las
 * inscripciones dadas de baja). Si el curso no cambió, la matrícula se conserva con su fecha;
 * si cambió, pasa al nuevo; y si ya no queda ninguna inscripción vigente, se elimina.
 * Se llama dentro de la misma transacción que crea, da de baja o borra la inscripción.
 */
export async function recalcularMatricula(
  estudianteDni: number,
  db: Pick<typeof prisma, "cicloLectivo" | "inscripcion" | "matricula"> = prisma,
): Promise<void> {
  const ciclo = await db.cicloLectivo.findFirst({ where: { actual: true }, select: { id: true } });
  if (!ciclo) return;

  const inscripciones = await db.inscripcion.findMany({
    where: { estudianteDni, estado: { not: "Discontinuo" }, cursada: { cicloLectivoId: ciclo.id } },
    select: { cursada: { select: { cursoId: true, curso: { select: { nivel: true } } } } },
  });

  const matricula = await db.matricula.findFirst({
    where: { estudianteDni, cicloLectivoId: ciclo.id },
  });

  if (inscripciones.length === 0) {
    if (matricula) await db.matricula.delete({ where: { id: matricula.id } });
    return;
  }

  const cursoMasAlto = inscripciones.reduce((max, { cursada }) =>
    cursada.curso.nivel > max.curso.nivel ? cursada : max, inscripciones[0].cursada);

  if (matricula?.cursoId === cursoMasAlto.cursoId) return;

  if (matricula) {
    await db.matricula.update({
      where: { id: matricula.id },
      data: { cursoId: cursoMasAlto.cursoId, fecha: hoyISO() },
    });
  } else {
    await db.matricula.create({
      data: { estudianteDni, cursoId: cursoMasAlto.cursoId, cicloLectivoId: ciclo.id, fecha: hoyISO() },
    });
  }
}
