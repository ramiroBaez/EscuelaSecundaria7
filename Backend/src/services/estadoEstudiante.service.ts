import { prisma } from "../config/prisma";
import type { EstadoEstudiante } from "../generated/prisma/client";
import { LIMITE_FALTAS_INSTITUCIONALES } from "../constants/reglasAcademicas";
import { hoyISO } from "../utils/fechas";

/**
 * Estado automático del estudiante (RN-15). Ninguna pantalla lo edita: se recalcula cuando cambia
 * lo que lo determina. Prioridad: Egresado > Desertor > Libre > Regular.
 *
 * - Egresado: estuvo matriculado en 6° año en un ciclo ya cerrado (puede adeudar materias). Es
 *   definitivo: una vez egresado no vuelve atrás (tampoco si el dato de origen cambia después).
 * - Desertor: estuvo matriculado en el ciclo anterior, no tiene matrícula en el actual y no egresó.
 *   Vuelve a Regular si se lo matricula.
 * - Libre: más de 28 faltas institucionales en el ciclo actual (falta = 1, media falta = 0,5;
 *   las justificadas no cuentan). Vuelve solo a Regular.
 */

type Ciclo = { id: number; fechaIni: string; fechaFin: string; actual: boolean };
type MatriculaConNivel = { cicloLectivoId: number; curso: { nivel: number } };
type Asistencia = { fecha: string; tipo: string; justificada: boolean };

/** Un ciclo está cerrado si ya pasó su fecha de fin o si hay otro ciclo actual posterior. */
export function cicloCerrado(ciclo: Ciclo, ciclos: Ciclo[], hoy: string): boolean {
  if (ciclo.fechaFin < hoy) return true;
  return !ciclo.actual && ciclos.some((otro) => otro.actual && otro.fechaIni > ciclo.fechaIni);
}

/** Faltas del ciclo: falta completa = 1, media falta = 0,5, las justificadas no cuentan. */
export function contarFaltas(asistencias: Asistencia[], ciclo: Pick<Ciclo, "fechaIni" | "fechaFin">): number {
  return asistencias
    .filter((a) => !a.justificada && a.fecha >= ciclo.fechaIni && a.fecha <= ciclo.fechaFin)
    .reduce((total, a) => total + (a.tipo === "FaltaCompleta" ? 1 : a.tipo === "MediaFalta" ? 0.5 : 0), 0);
}

export interface DatosEstado {
  estadoActual: EstadoEstudiante;
  ciclos: Ciclo[];
  matriculas: MatriculaConNivel[];
  asistencias: Asistencia[];
  hoy?: string;
}

/** Calcula el estado que corresponde (función pura: la usan el alta de datos y los tests). */
export function calcularEstado({ estadoActual, ciclos, matriculas, asistencias, hoy = hoyISO() }: DatosEstado): EstadoEstudiante {
  if (estadoActual === "Egresado") return "Egresado";

  const ciclosPorId = new Map(ciclos.map((c) => [c.id, c]));

  const egreso = matriculas.some((m) => {
    const ciclo = ciclosPorId.get(m.cicloLectivoId);
    return m.curso.nivel === 6 && ciclo !== undefined && cicloCerrado(ciclo, ciclos, hoy);
  });
  if (egreso) return "Egresado";

  const actual = ciclos.find((c) => c.actual);
  if (!actual) return estadoActual === "Desertor" ? "Desertor" : "Regular";

  const matriculadoEnActual = matriculas.some((m) => m.cicloLectivoId === actual.id);

  if (!matriculadoEnActual) {
    // Ciclo anterior: el cerrado más reciente anterior al actual.
    const anterior = ciclos
      .filter((c) => c.id !== actual.id && c.fechaFin < actual.fechaIni)
      .sort((a, b) => b.fechaFin.localeCompare(a.fechaFin))[0];
    if (anterior && matriculas.some((m) => m.cicloLectivoId === anterior.id)) return "Desertor";
  }

  return contarFaltas(asistencias, actual) > LIMITE_FALTAS_INSTITUCIONALES ? "Libre" : "Regular";
}

function agruparPorDni<T extends { estudianteDni: number }>(filas: T[]): Map<number, T[]> {
  const grupos = new Map<number, T[]>();
  for (const fila of filas) {
    grupos.set(fila.estudianteDni, [...(grupos.get(fila.estudianteDni) ?? []), fila]);
  }
  return grupos;
}

type Db = Pick<typeof prisma, "estudiante" | "cicloLectivo" | "matricula" | "asistenciaInstitucional">;

/** Recalcula (y guarda, si cambió) el estado de un estudiante. Devuelve el estado resultante. */
export async function recalcularEstado(dni: number, db: Db = prisma): Promise<EstadoEstudiante | null> {
  const estudiante = await db.estudiante.findUnique({ where: { dni }, select: { id: true, estado: true } });
  if (!estudiante) return null;

  const [ciclos, matriculas, asistencias] = await Promise.all([
    db.cicloLectivo.findMany(),
    db.matricula.findMany({ where: { estudianteDni: dni }, select: { cicloLectivoId: true, curso: { select: { nivel: true } } } }),
    db.asistenciaInstitucional.findMany({ where: { estudianteDni: dni }, select: { fecha: true, tipo: true, justificada: true } }),
  ]);

  const nuevo = calcularEstado({ estadoActual: estudiante.estado, ciclos, matriculas, asistencias });
  if (nuevo !== estudiante.estado) {
    await db.estudiante.update({ where: { id: estudiante.id }, data: { estado: nuevo } });
  }
  return nuevo;
}

/**
 * Recalcula el estado de todos los estudiantes: al marcar un ciclo como actual y al arrancar la
 * API (toma los ciclos que cerraron por fecha). Devuelve cuántos cambiaron.
 */
export async function recalcularEstadoDeTodos(db: Db = prisma): Promise<number> {
  const [estudiantes, ciclos, matriculas, asistencias] = await Promise.all([
    db.estudiante.findMany({ select: { id: true, dni: true, estado: true } }),
    db.cicloLectivo.findMany(),
    db.matricula.findMany({ select: { estudianteDni: true, cicloLectivoId: true, curso: { select: { nivel: true } } } }),
    db.asistenciaInstitucional.findMany({ select: { estudianteDni: true, fecha: true, tipo: true, justificada: true } }),
  ]);

  const matriculasDe = agruparPorDni(matriculas);
  const asistenciasDe = agruparPorDni(asistencias);

  let cambiaron = 0;
  for (const estudiante of estudiantes) {
    const nuevo = calcularEstado({
      estadoActual: estudiante.estado,
      ciclos,
      matriculas: matriculasDe.get(estudiante.dni) ?? [],
      asistencias: asistenciasDe.get(estudiante.dni) ?? [],
    });
    if (nuevo !== estudiante.estado) {
      await db.estudiante.update({ where: { id: estudiante.id }, data: { estado: nuevo } });
      cambiaron++;
    }
  }
  return cambiaron;
}

/**
 * Materias que el estudiante adeuda: tiene una inscripción Desaprobada, Libre o Discontinuo y
 * ninguna Aprobada en esa materia. Un egresado puede adeudar materias (RN-06 y HU-062).
 */
export async function materiasAdeudadas(
  dni: number,
  db: Pick<typeof prisma, "inscripcion"> = prisma,
): Promise<number[]> {
  const inscripciones = await db.inscripcion.findMany({
    where: { estudianteDni: dni },
    select: { estado: true, cursada: { select: { materiaId: true } } },
  });

  const aprobadas = new Set(inscripciones.filter((i) => i.estado === "Aprobada").map((i) => i.cursada.materiaId));
  const adeudadas = inscripciones
    .filter((i) => ["Desaprobado", "Libre", "Discontinuo"].includes(i.estado))
    .map((i) => i.cursada.materiaId)
    .filter((materiaId) => !aprobadas.has(materiaId));

  return [...new Set(adeudadas)];
}
