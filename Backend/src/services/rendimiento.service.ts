import { prisma } from "../config/prisma";
import type { EstadoInscripcion, TipoInscripcion } from "../generated/prisma/client";
import { NoEncontradoError } from "../errors/app.error";
import {
  NOTA_APROBACION,
  NOTA_APROBACION_INTENSIFICA,
  UMBRAL_ASISTENCIA,
} from "../constants/reglasAcademicas";

/**
 * Rendimiento de una inscripción: asistencia y condiciones de aprobación, calculadas
 * en un solo lugar. Las inasistencias de cada carga son las DE ESE PERÍODO: las de la
 * cursada son la suma de todos sus períodos.
 */

type CargaConInasistencias = { inasistencias: number | null };

/** Suma las inasistencias de todos los períodos (cargas numéricas y valorativas). */
export function sumarInasistencias(...listas: CargaConInasistencias[][]): number {
  return listas.flat().reduce((total, carga) => total + (carga.inasistencias ?? 0), 0);
}

/**
 * % de asistencia (0-100, sin redondear). null si la cursada todavía no tiene
 * clases dictadas: no hay con qué calcularlo.
 */
export function porcentajeAsistencia(cantidadClases: number, inasistencias: number): number | null {
  if (cantidadClases <= 0) return null;
  const porcentaje = ((cantidadClases - inasistencias) / cantidadClases) * 100;
  return Math.min(100, Math.max(0, porcentaje));
}

/** Umbral de aprobación según el tipo de inscripción (RN-05 y RN-13). */
export const umbralAprobacion = (tipo: TipoInscripcion): number =>
  tipo === "Intensifica" ? NOTA_APROBACION_INTENSIFICA : NOTA_APROBACION;

/** Estado que le corresponde a una inscripción según su nota final. */
export const estadoPorNotaFinal = (tipo: TipoInscripcion, notaFinal: number): EstadoInscripcion =>
  notaFinal >= umbralAprobacion(tipo) ? "Aprobada" : "Desaprobado";

export interface InscripcionConRendimiento {
  tipo: TipoInscripcion;
  estado: EstadoInscripcion;
  cursada: { cantidadClases: number };
  cargasNumericas: { calificacion: number | null; inasistencias: number | null }[];
  cargasValorativas: { calificacion: string | null; inasistencias: number | null }[];
  cargasIntensificacion: { calificacionFinal: number }[];
}

export const rendimientoInclude = {
  cursada: { select: { cantidadClases: true } },
  cargasNumericas: { select: { calificacion: true, inasistencias: true } },
  cargasValorativas: { select: { calificacion: true, inasistencias: true } },
  cargasIntensificacion: { select: { calificacionFinal: true } },
} as const;

/** % de asistencia de una inscripción ya cargada con sus cargas. */
export function asistenciaDe(inscripcion: InscripcionConRendimiento): number | null {
  return porcentajeAsistencia(
    inscripcion.cursada.cantidadClases,
    sumarInasistencias(inscripcion.cargasNumericas, inscripcion.cargasValorativas),
  );
}

export interface HabilitacionNotaFinal {
  habilitada: boolean;
  /** Motivo concreto por el que no se puede cargar la nota final. */
  motivo?: string;
}

/**
 * ¿Se puede cargar la nota final? Exige: inscripción Regular y no Oyente, al menos una
 * carga, ≥ 75% de asistencia, ninguna valorativa en TED y todas las numéricas del ciclo
 * ≥ 7 (en una intensificación: todas las cargas de intensificación ≥ 4).
 */
export function evaluarNotaFinal(inscripcion: InscripcionConRendimiento): HabilitacionNotaFinal {
  const no = (motivo: string): HabilitacionNotaFinal => ({ habilitada: false, motivo });

  if (inscripcion.tipo === "Oyente") return no("Los oyentes no tienen calificaciones");
  if (inscripcion.estado !== "Regular") {
    return no(`La inscripción está ${inscripcion.estado}: solo se carga nota final a las Regulares`);
  }

  const intensifica = inscripcion.tipo === "Intensifica";
  const cantidadCargas = intensifica
    ? inscripcion.cargasIntensificacion.length
    : inscripcion.cargasNumericas.length + inscripcion.cargasValorativas.length;
  if (cantidadCargas === 0) return no("No tiene calificaciones cargadas");

  const asistencia = asistenciaDe(inscripcion);
  if (asistencia !== null && asistencia < UMBRAL_ASISTENCIA) {
    return no(`Tiene ${Math.round(asistencia)}% de asistencia: se exige al menos ${UMBRAL_ASISTENCIA}%`);
  }

  if (intensifica) {
    if (inscripcion.cargasIntensificacion.some((c) => c.calificacionFinal < NOTA_APROBACION_INTENSIFICA)) {
      return no(`Tiene una calificación de intensificación menor a ${NOTA_APROBACION_INTENSIFICA}`);
    }
    return { habilitada: true };
  }

  if (inscripcion.cargasValorativas.some((c) => c.calificacion === "TED")) {
    return no("Tiene una calificación valorativa en TED");
  }

  if (inscripcion.cargasNumericas.some((c) => c.calificacion !== null && c.calificacion < NOTA_APROBACION)) {
    return no(`Tiene una calificación numérica menor a ${NOTA_APROBACION}`);
  }

  return { habilitada: true };
}

/**
 * Regularidad automática (RN-11): una inscripción Regular que baja del 75% de asistencia
 * pasa a Libre; una Libre que vuelve a ≥ 75% vuelve a Regular. Solo toca inscripciones
 * Regular o Libre que no sean de Oyente. Devuelve el estado resultante.
 */
export async function recalcularRegularidad(
  inscripcionId: number,
  db: Pick<typeof prisma, "inscripcion"> = prisma,
): Promise<EstadoInscripcion> {
  const inscripcion = await db.inscripcion.findUnique({
    where: { id: inscripcionId },
    include: rendimientoInclude,
  });

  if (!inscripcion) {
    throw new NoEncontradoError();
  }

  if (inscripcion.tipo === "Oyente" || (inscripcion.estado !== "Regular" && inscripcion.estado !== "Libre")) {
    return inscripcion.estado;
  }

  const asistencia = asistenciaDe(inscripcion);
  if (asistencia === null) {
    return inscripcion.estado;
  }

  const nuevo: EstadoInscripcion = asistencia < UMBRAL_ASISTENCIA ? "Libre" : "Regular";
  if (nuevo !== inscripcion.estado) {
    await db.inscripcion.update({ where: { id: inscripcionId }, data: { estado: nuevo } });
  }
  return nuevo;
}

/** Recalcula la regularidad de todas las inscripciones de una cursada (cambió la cantidad de clases). */
export async function recalcularRegularidadDeCursada(cursadaId: number): Promise<void> {
  const inscripciones = await prisma.inscripcion.findMany({
    where: { cursadaId, tipo: { not: "Oyente" }, estado: { in: ["Regular", "Libre"] } },
    select: { id: true },
  });
  for (const { id } of inscripciones) {
    await recalcularRegularidad(id);
  }
}
