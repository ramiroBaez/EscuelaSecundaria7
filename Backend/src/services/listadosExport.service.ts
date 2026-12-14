/**
 * Consultas de las listas que en pantalla arma el navegador cruzando varios endpoints. Aplican
 * el mismo alcance por fila y los mismos criterios que esas pantallas.
 */
import { prisma } from "../config/prisma";
import { NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { hoyISO } from "../utils/fechas";
import { filtroInscripcionPorCursada, type Alcance } from "./alcance.service";
import { filtroMatricula } from "./matricula.service";

const cargas = { cargasNumericas: true, cargasValorativas: true, cargasIntensificacion: true } as const;

/** Sin estudiantes dados de baja, desertores ni egresados: no tienen clase. */
const estudianteEnCurso = { activo: true, estado: { notIn: ["Desertor" as const, "Egresado" as const] } };

async function cicloActual() {
  const ciclo = await prisma.cicloLectivo.findFirst({ where: { actual: true } });
  if (!ciclo) throw new SolicitudInvalidaError("No hay un ciclo lectivo actual");
  return ciclo;
}

/** Quiénes ejercieron como docentes y qué cargos tiene hoy cada persona. */
export async function cargosDelPersonal() {
  const asignaciones = await prisma.asignacionHoraria.findMany({
    select: { personalId: true, tipoCargo: true, fechaFin: true },
  });
  const hoy = hoyISO();
  const docentes = new Set(asignaciones.filter((a) => a.tipoCargo === "Profesor").map((a) => a.personalId));
  const vigentes = new Map<number, Set<string>>();
  for (const { personalId, tipoCargo, fechaFin } of asignaciones) {
    if (fechaFin !== null && fechaFin < hoy) continue;
    vigentes.set(personalId, (vigentes.get(personalId) ?? new Set()).add(tipoCargo));
  }
  return { docentes, vigentes };
}

export async function matriculadosDeCurso(cursoId: number, alcance: Alcance) {
  const curso = await prisma.curso.findUnique({ where: { id: cursoId } });
  if (!curso) throw new NoEncontradoError("El curso no existe");

  const ciclo = await cicloActual();
  const matriculas = await prisma.matricula.findMany({
    where: {
      AND: [filtroMatricula(alcance), { cursoId, cicloLectivoId: ciclo.id, estudiante: estudianteEnCurso }],
    },
    include: { estudiante: true },
  });
  return { curso, ciclo, matriculas };
}

export async function inscriptosDeCursada(cursadaId: number, alcance: Alcance) {
  const cursada = await prisma.cursada.findUnique({
    where: { id: cursadaId },
    include: { materia: true, curso: true, cicloLectivo: true },
  });
  // Fuera del alcance responde 404: no se confirma que exista.
  if (!cursada || (alcance.cursadasIds !== null && !alcance.cursadasIds.includes(cursadaId))) {
    throw new NoEncontradoError("La cursada no existe");
  }

  const [periodos, inscripciones] = await Promise.all([
    prisma.periodoCarga.findMany({ where: { cicloLectivoId: cursada.cicloLectivoId }, orderBy: { fechaIni: "asc" } }),
    prisma.inscripcion.findMany({ where: { cursadaId }, include: { estudiante: true, ...cargas } }),
  ]);
  return { cursada, periodos, inscripciones };
}

export async function inscriptosDeMesa(mesaId: number) {
  const mesa = await prisma.mesasDeExamen.findUnique({
    where: { id: mesaId },
    include: { materia: true, personal: true, inscripciones: { include: { estudiante: true } } },
  });
  if (!mesa) throw new NoEncontradoError("La mesa de examen no existe");

  // Intentos: inscripciones a mesas de la misma materia, incluida esta.
  const historial = await prisma.inscripcionMesa.findMany({
    where: {
      estudianteDni: { in: mesa.inscripciones.map((i) => i.estudianteDni) },
      mesa: { materiaId: mesa.materiaId },
    },
    select: { estudianteDni: true },
  });
  const intentos = new Map<number, number>();
  for (const { estudianteDni } of historial) intentos.set(estudianteDni, (intentos.get(estudianteDni) ?? 0) + 1);

  return { mesa, intentos };
}

export async function intensificaciones(alcance: Alcance, cursoId?: number) {
  const ciclo = await cicloActual();
  const [periodos, matriculas, inscripciones] = await Promise.all([
    prisma.periodoCarga.findMany({
      // Solo los períodos de intensificación ya concluidos, como la pantalla.
      where: { cicloLectivoId: ciclo.id, tipo: "Intensificacion", fechaFin: { lt: hoyISO() } },
      orderBy: { fechaIni: "asc" },
    }),
    prisma.matricula.findMany({
      where: {
        AND: [
          filtroMatricula(alcance),
          { cicloLectivoId: ciclo.id, ...(cursoId ? { cursoId } : {}), estudiante: estudianteEnCurso },
        ],
      },
      include: { estudiante: true, curso: true },
    }),
    prisma.inscripcion.findMany({
      where: { AND: [filtroInscripcionPorCursada(alcance), { tipo: "Intensifica" }] },
      include: {
        cursada: { include: { materia: true } },
        cursadaIntensificacion: { include: { materia: true } },
        cargasIntensificacion: true,
      },
    }),
  ]);

  // Cuenta si la intensificación se cursa en el ciclo actual.
  const delCiclo = inscripciones.filter(
    (i) => (i.cursadaIntensificacion ?? i.cursada).cicloLectivoId === ciclo.id,
  );
  return { ciclo, periodos, matriculas, inscripciones: delCiclo };
}
