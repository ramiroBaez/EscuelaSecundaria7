import { prisma } from "../config/prisma";
import { NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { porcentajeAsistencia, sumarInasistencias } from "./rendimiento.service";
import { materiasAdeudadas } from "./estadoEstudiante.service";

/** Ciclo pedido o, si no se pidió ninguno, el actual. */
export async function resolverCiclo(cicloLectivoId?: number) {
  const ciclo = cicloLectivoId
    ? await prisma.cicloLectivo.findUnique({ where: { id: cicloLectivoId } })
    : await prisma.cicloLectivo.findFirst({ where: { actual: true } });

  if (!ciclo) {
    if (cicloLectivoId) throw new NoEncontradoError("El ciclo lectivo no existe");
    throw new SolicitudInvalidaError("No hay un ciclo lectivo actual: indicá cicloLectivoId");
  }

  return ciclo;
}

/** % de asistencia que calcula el back (null si la cursada no tiene clases cargadas), redondeado. */
const redondear = (porcentaje: number | null) => (porcentaje === null ? null : Math.round(porcentaje));

/** Nota de una carga en un período, sin importar su tipo. */
type NotaDePeriodo = { calificacion: number | string | null; inasistencias: number | null };

/**
 * Totalizadora de un curso: por cada matriculado del ciclo, una fila por cada cursada del curso
 * donde está inscripto (más las intensificaciones que cursa en este curso), con la nota de cada
 * período de carga, la nota final, el estado y las inasistencias.
 */
export async function totalizadora(cursoId: number, cicloLectivoId?: number) {
  const curso = await prisma.curso.findUnique({ where: { id: cursoId } });

  if (!curso) {
    throw new NoEncontradoError();
  }

  const ciclo = await resolverCiclo(cicloLectivoId);

  const [periodos, cursadas, matriculas] = await Promise.all([
    prisma.periodoCarga.findMany({ where: { cicloLectivoId: ciclo.id }, orderBy: { fechaIni: "asc" } }),
    prisma.cursada.findMany({
      where: { cursoId, cicloLectivoId: ciclo.id },
      include: { materia: { select: { id: true, nombre: true } } },
    }),
    prisma.matricula.findMany({
      where: { cursoId, cicloLectivoId: ciclo.id },
      include: {
        estudiante: { select: { id: true, dni: true, apellido: true, nombre: true, estado: true, activo: true } },
      },
    }),
  ]);

  const cursadasPorId = new Map(cursadas.map((cursada) => [cursada.id, cursada]));
  const cursadasIds = [...cursadasPorId.keys()];
  const dnis = matriculas.map((matricula) => matricula.estudianteDni);

  const inscripciones = await prisma.inscripcion.findMany({
    where: {
      estudianteDni: { in: dnis },
      OR: [{ cursadaId: { in: cursadasIds } }, { cursadaIntensificacionId: { in: cursadasIds } }],
    },
    include: { cargasNumericas: true, cargasValorativas: true, cargasIntensificacion: true },
  });

  const estudiantes = matriculas
    .map(({ estudiante }) => estudiante)
    .sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre))
    .map((estudiante) => ({
      ...estudiante,
      filas: inscripciones
        .filter((inscripcion) => inscripcion.estudianteDni === estudiante.dni)
        .map((inscripcion) => {
          // Una intensificación se muestra en el curso donde se cursa la intensificación.
          const esIntensificacion = inscripcion.tipo === "Intensifica";
          const cursadaMostrada = cursadasPorId.get(
            esIntensificacion && inscripcion.cursadaIntensificacionId
              ? inscripcion.cursadaIntensificacionId
              : inscripcion.cursadaId,
          );

          if (!cursadaMostrada) return null;

          const notas: Record<number, NotaDePeriodo> = {};
          for (const carga of inscripcion.cargasNumericas) {
            notas[carga.periodoCargaId] = { calificacion: carga.calificacion, inasistencias: carga.inasistencias };
          }
          for (const carga of inscripcion.cargasValorativas) {
            notas[carga.periodoCargaId] = { calificacion: carga.calificacion, inasistencias: carga.inasistencias };
          }
          for (const carga of inscripcion.cargasIntensificacion) {
            notas[carga.periodoCargaId] = { calificacion: carga.calificacionFinal, inasistencias: null };
          }

          return {
            inscripcionId: inscripcion.id,
            cursadaId: cursadaMostrada.id,
            materia: cursadaMostrada.materia.nombre,
            tipo: inscripcion.tipo,
            estado: inscripcion.estado,
            notaFinal: inscripcion.notaFinal,
            intensificacion: esIntensificacion,
            inasistencias: Object.values(notas).reduce((total, nota) => total + (nota.inasistencias ?? 0), 0),
            porcentajeAsistencia: redondear(
              porcentajeAsistencia(
                cursadasPorId.get(inscripcion.cursadaId)?.cantidadClases ?? 0,
                sumarInasistencias(inscripcion.cargasNumericas, inscripcion.cargasValorativas),
              ),
            ),
            notas,
          };
        })
        .filter((fila) => fila !== null),
    }));

  return {
    curso: { id: curso.id, nivel: curso.nivel, nombre: curso.nombre, turno: curso.turno },
    cicloLectivo: ciclo,
    periodos: periodos.map(({ id, descripcion, tipo, fechaIni, fechaFin }) => ({
      id,
      descripcion,
      tipo,
      fechaIni,
      fechaFin,
    })),
    estudiantes,
  };
}

/** Datos del estudiante que identifican cada reporte. */
const estudianteReporteSelect = {
  id: true,
  dni: true,
  apellido: true,
  nombre: true,
  folio: true,
  libro: true,
  estado: true,
  activo: true,
  fechaNacimiento: true,
  nacionalidad: true,
} as const;

async function buscarEstudiante(dni: number) {
  const estudiante = await prisma.estudiante.findUnique({ where: { dni }, select: estudianteReporteSelect });

  if (!estudiante) {
    throw new NoEncontradoError("No existe un estudiante con ese DNI");
  }

  return estudiante;
}

/**
 * Boletín de un estudiante en un ciclo lectivo: por cada materia donde estuvo inscripto, la nota
 * de cada período de carga, la nota final, el estado y las inasistencias; y el resumen de la
 * asistencia institucional del ciclo.
 */
export async function boletin(dni: number, cicloLectivoId?: number) {
  const estudiante = await buscarEstudiante(dni);
  const ciclo = await resolverCiclo(cicloLectivoId);

  const [periodos, matricula, inscripciones, asistencias] = await Promise.all([
    prisma.periodoCarga.findMany({ where: { cicloLectivoId: ciclo.id }, orderBy: { fechaIni: "asc" } }),
    prisma.matricula.findFirst({
      where: { estudianteDni: dni, cicloLectivoId: ciclo.id },
      include: { curso: true },
    }),
    prisma.inscripcion.findMany({
      where: {
        estudianteDni: dni,
        OR: [{ cursada: { cicloLectivoId: ciclo.id } }, { cursadaIntensificacion: { cicloLectivoId: ciclo.id } }],
      },
      include: {
        cursada: { include: { materia: true } },
        cursadaIntensificacion: { include: { materia: true } },
        cargasNumericas: true,
        cargasValorativas: true,
        cargasIntensificacion: true,
      },
    }),
    prisma.asistenciaInstitucional.findMany({
      where: { estudianteDni: dni, fecha: { gte: ciclo.fechaIni, lte: ciclo.fechaFin } },
    }),
  ]);

  const materias = inscripciones
    .map((inscripcion) => {
      const esIntensificacion = inscripcion.tipo === "Intensifica" && inscripcion.cursadaIntensificacion !== null;
      const cursada = esIntensificacion ? inscripcion.cursadaIntensificacion! : inscripcion.cursada;
      const notas: Record<number, NotaDePeriodo> = {};

      for (const carga of inscripcion.cargasNumericas) {
        notas[carga.periodoCargaId] = { calificacion: carga.calificacion, inasistencias: carga.inasistencias };
      }
      for (const carga of inscripcion.cargasValorativas) {
        notas[carga.periodoCargaId] = { calificacion: carga.calificacion, inasistencias: carga.inasistencias };
      }
      for (const carga of inscripcion.cargasIntensificacion) {
        notas[carga.periodoCargaId] = { calificacion: carga.calificacionFinal, inasistencias: null };
      }

      return {
        inscripcionId: inscripcion.id,
        materia: cursada.materia.nombre,
        tipo: inscripcion.tipo,
        intensificacion: esIntensificacion,
        estado: inscripcion.estado,
        notaFinal: inscripcion.notaFinal,
        inasistencias: Object.values(notas).reduce((total, nota) => total + (nota.inasistencias ?? 0), 0),
        porcentajeAsistencia: redondear(
          porcentajeAsistencia(
            inscripcion.cursada.cantidadClases,
            sumarInasistencias(inscripcion.cargasNumericas, inscripcion.cargasValorativas),
          ),
        ),
        notas,
      };
    })
    .sort((a, b) => a.materia.localeCompare(b.materia));

  return {
    estudiante,
    cicloLectivo: ciclo,
    curso: matricula ? { id: matricula.curso.id, nivel: matricula.curso.nivel, nombre: matricula.curso.nombre } : null,
    periodos: periodos.map(({ id, descripcion, tipo, fechaIni, fechaFin }) => ({ id, descripcion, tipo, fechaIni, fechaFin })),
    materias,
    asistencia: {
      faltasCompletas: asistencias.filter((a) => a.tipo === "FaltaCompleta").length,
      mediasFaltas: asistencias.filter((a) => a.tipo === "MediaFalta").length,
      justificadas: asistencias.filter((a) => a.tipo !== "AsistenciaCompleta" && a.justificada).length,
    },
  };
}

/**
 * Datos para los certificados de un estudiante (alumno regular y analítico en trámite): su
 * situación actual, el curso donde está matriculado y las materias aprobadas con su ciclo.
 * "Regular" exige estar activo, con estado Regular y matriculado en el ciclo actual.
 * El analítico en trámite es solo para egresados y matriculados activos en 6° año.
 */
export async function certificado(dni: number) {
  const estudiante = await buscarEstudiante(dni);
  const cicloActual = await prisma.cicloLectivo.findFirst({ where: { actual: true } });

  const matricula = cicloActual
    ? await prisma.matricula.findFirst({
        where: { estudianteDni: dni, cicloLectivoId: cicloActual.id },
        include: { curso: true },
      })
    : null;

  const aprobadas = await prisma.inscripcion.findMany({
    where: { estudianteDni: dni, estado: "Aprobada" },
    include: { cursada: { include: { materia: true, cicloLectivo: true } } },
  });

  const pendientes = await prisma.inscripcion.count({
    where: { estudianteDni: dni, estado: { in: ["Desaprobado", "Libre"] } },
  });

  return {
    estudiante,
    cicloActual,
    curso: matricula ? { id: matricula.curso.id, nivel: matricula.curso.nivel, nombre: matricula.curso.nombre } : null,
    esRegular: estudiante.activo && estudiante.estado === "Regular" && matricula !== null,
    puedeAnalitico: estudiante.estado === "Egresado" || (estudiante.activo && matricula?.curso.nivel === 6),
    materiasAprobadas: aprobadas
      .map((inscripcion) => ({
        materia: inscripcion.cursada.materia.nombre,
        nivel: inscripcion.cursada.materia.nivel,
        cicloLectivo: inscripcion.cursada.cicloLectivo.fechaIni.slice(0, 4),
        notaFinal: inscripcion.notaFinal,
      }))
      .sort((a, b) => a.nivel - b.nivel || a.materia.localeCompare(b.materia)),
    materiasPendientes: pendientes,
    // Un egresado puede adeudar materias (RN-06): el certificado lo indica.
    adeudaMaterias: (await materiasAdeudadas(dni)).length > 0,
    fechaEmision: new Date().toISOString().slice(0, 10),
  };
}

/**
 * Métricas de un ciclo lectivo: matrícula por curso, porcentaje de aprobación por materia,
 * estudiantes libres e inasistencias promedio por inscripción.
 */
export async function metricas(cicloLectivoId?: number) {
  const ciclo = await resolverCiclo(cicloLectivoId);

  const [matriculas, inscripciones, libres] = await Promise.all([
    prisma.matricula.findMany({ where: { cicloLectivoId: ciclo.id }, include: { curso: true } }),
    prisma.inscripcion.findMany({
      where: { cursada: { cicloLectivoId: ciclo.id } },
      include: {
        cursada: { include: { materia: true } },
        cargasNumericas: { select: { inasistencias: true } },
        cargasValorativas: { select: { inasistencias: true } },
      },
    }),
    prisma.estudiante.count({ where: { estado: "Libre", activo: true } }),
  ]);

  const matriculaPorCurso = new Map<number, { cursoId: number; nivel: number; nombre: string; matriculados: number }>();
  for (const { curso } of matriculas) {
    const actual = matriculaPorCurso.get(curso.id) ?? { cursoId: curso.id, nivel: curso.nivel, nombre: curso.nombre, matriculados: 0 };
    actual.matriculados += 1;
    matriculaPorCurso.set(curso.id, actual);
  }

  const aprobacionPorMateria = new Map<number, { materiaId: number; materia: string; nivel: number; inscriptos: number; aprobados: number }>();
  let totalInasistencias = 0;

  for (const inscripcion of inscripciones) {
    const { materia } = inscripcion.cursada;
    const actual = aprobacionPorMateria.get(materia.id) ?? { materiaId: materia.id, materia: materia.nombre, nivel: materia.nivel, inscriptos: 0, aprobados: 0 };
    actual.inscriptos += 1;
    if (inscripcion.estado === "Aprobada") actual.aprobados += 1;
    aprobacionPorMateria.set(materia.id, actual);

    totalInasistencias += [...inscripcion.cargasNumericas, ...inscripcion.cargasValorativas].reduce(
      (total, carga) => total + (carga.inasistencias ?? 0),
      0,
    );
  }

  return {
    cicloLectivo: ciclo,
    matriculaPorCurso: [...matriculaPorCurso.values()].sort((a, b) => a.nivel - b.nivel || a.nombre.localeCompare(b.nombre)),
    totalMatriculados: matriculas.length,
    aprobacionPorMateria: [...aprobacionPorMateria.values()]
      .map((materia) => ({
        ...materia,
        porcentaje: materia.inscriptos === 0 ? 0 : Math.round((materia.aprobados / materia.inscriptos) * 100),
      }))
      .sort((a, b) => a.materia.localeCompare(b.materia) || a.nivel - b.nivel),
    libres,
    inscripciones: inscripciones.length,
    inasistenciasPromedio: inscripciones.length === 0 ? 0 : Math.round((totalInasistencias / inscripciones.length) * 10) / 10,
  };
}
