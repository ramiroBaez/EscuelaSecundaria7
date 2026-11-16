import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { MAXIMO_PREVIAS_MISMA_FECHA_MESA, NOTA_APROBACION_MESA } from "../constants/reglasAcademicas";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { InscripcionMesa } from "../types/inscripcionMesa.types";
import { hoyISO } from "../utils/fechas";
import { materiasAdeudadas } from "./estadoEstudiante.service";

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

/**
 * Reglas de la mesa y del egresado al inscribir o cambiar de mesa/estudiante:
 *  - fecha de inscripción <= fecha de la mesa;
 *  - cupo disponible (si es alta o cambia de mesa);
 *  - solo egresados activos (RN-09);
 *  - debe adeudar la materia de la mesa (HU-062);
 *  - máximo 3 materias previas en la misma fecha de mesa (RN-16).
 */
async function validarMesaYReglas(
  datos: { mesaId: number; estudianteDni: number; fechaInscripcion: string },
  {
    verificarCupo,
    verificarElegibilidad,
    idActual,
  }: { verificarCupo: boolean; verificarElegibilidad: boolean; idActual?: number },
) {
  const mesa = await prisma.mesasDeExamen.findUnique({ where: { id: datos.mesaId } });

  if (!mesa) {
    throw new SolicitudInvalidaError("La mesa de examen no existe");
  }

  if (datos.fechaInscripcion > mesa.fecha) {
    throw new SolicitudInvalidaError("La fecha de inscripción no puede ser posterior a la fecha de la mesa");
  }

  if (verificarCupo) {
    const inscriptos = await prisma.inscripcionMesa.count({
      where: { mesaId: datos.mesaId, ...(idActual !== undefined ? { id: { not: idActual } } : {}) },
    });
    if (inscriptos >= mesa.cupo) {
      throw new ConflictoError("La mesa de examen no tiene cupo disponible");
    }
  }

  if (verificarElegibilidad) {
    const estudiante = await prisma.estudiante.findUnique({ where: { dni: datos.estudianteDni } });
    if (!estudiante) {
      throw new SolicitudInvalidaError("El estudiante no existe");
    }
    if (!estudiante.activo || estudiante.estado !== "Egresado") {
      throw new ConflictoError("Solo pueden inscribirse a una mesa de examen los egresados activos");
    }

    const adeudadas = await materiasAdeudadas(datos.estudianteDni);
    if (!adeudadas.includes(mesa.materiaId)) {
      throw new ConflictoError("El egresado no adeuda esta materia");
    }

    const enMismaFecha = await prisma.inscripcionMesa.count({
      where: {
        estudianteDni: datos.estudianteDni,
        mesa: { fecha: mesa.fecha },
        ...(idActual !== undefined ? { id: { not: idActual } } : {}),
      },
    });
    if (enMismaFecha >= MAXIMO_PREVIAS_MISMA_FECHA_MESA) {
      throw new ConflictoError(
        `El egresado ya alcanzó el máximo de ${MAXIMO_PREVIAS_MISMA_FECHA_MESA} materias previas en la misma fecha de mesa`,
      );
    }
  }

  return mesa;
}

/** Con nota >= 4 (y asistencia), la inscripción adeudada de la materia pasa a Aprobada (S2). */
async function aprobarMateriaSiCorresponde(
  tx: Prisma.TransactionClient,
  estudianteDni: number,
  materiaId: number,
  asistio: boolean,
  nota: number | null | undefined,
): Promise<void> {
  if (!asistio || nota === null || nota === undefined || nota < NOTA_APROBACION_MESA) return;

  const adeudada = await tx.inscripcion.findFirst({
    where: {
      estudianteDni,
      estado: { in: ["Desaprobado", "Libre", "Discontinuo"] },
      cursada: { materiaId },
    },
    orderBy: [{ fecha: "desc" }, { id: "desc" }],
    select: { id: true },
  });

  if (adeudada) {
    await tx.inscripcion.update({
      where: { id: adeudada.id },
      data: { estado: "Aprobada", notaFinal: nota },
    });
  }
}

export async function create(datos: Omit<InscripcionMesa, "id">): Promise<InscripcionMesa> {
  validarNota(datos.asistio, datos.nota);
  const mesa = await validarMesaYReglas(datos, { verificarCupo: true, verificarElegibilidad: true });

  return prisma.$transaction(async (tx) => {
    const creada = await tx.inscripcionMesa.create({ data: datos });
    await aprobarMateriaSiCorresponde(tx, datos.estudianteDni, mesa.materiaId, datos.asistio, datos.nota);
    return creada;
  });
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
  const estudianteDni = datos.estudianteDni ?? actual.estudianteDni;
  const asistio = datos.asistio ?? actual.asistio;
  const nota = datos.nota !== undefined ? datos.nota : actual.nota;
  const cambioDestino = mesaId !== actual.mesaId || estudianteDni !== actual.estudianteDni;

  validarNota(asistio, nota);
  const mesa = await validarMesaYReglas(
    {
      mesaId,
      estudianteDni,
      fechaInscripcion: datos.fechaInscripcion ?? actual.fechaInscripcion,
    },
    {
      verificarCupo: mesaId !== actual.mesaId,
      verificarElegibilidad: cambioDestino,
      idActual: id,
    },
  );

  return prisma.$transaction(async (tx) => {
    const actualizada = await tx.inscripcionMesa.update({ where: { id }, data: datos });
    await aprobarMateriaSiCorresponde(tx, estudianteDni, mesa.materiaId, asistio, nota);
    return actualizada;
  });
}

export async function remove(id: number): Promise<InscripcionMesa> {
  const actual = await prisma.inscripcionMesa.findUnique({ where: { id } });

  if (!actual) {
    throw new NoEncontradoError();
  }

  const mesa = await prisma.mesasDeExamen.findUnique({ where: { id: actual.mesaId } });
  if (mesa && hoyISO() > mesa.fecha) {
    throw new ConflictoError("No se puede dar de baja una inscripción después de la fecha de la mesa");
  }

  return prisma.inscripcionMesa.delete({ where: { id } });
}
