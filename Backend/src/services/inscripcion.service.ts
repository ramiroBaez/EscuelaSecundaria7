import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, filtroInscripcionPorCursada, type Alcance } from "./alcance.service";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { Inscripcion } from "../types/inscripcion.types";
import { recalcularMatricula } from "./matricula.service";
import { evaluarNotaFinal, estadoPorNotaFinal, recalcularRegularidad, rendimientoInclude } from "./rendimiento.service";
import { MAXIMO_INSCRIPCIONES_POR_CICLO, MAXIMO_INTENSIFICACIONES_POR_CICLO } from "../constants/reglasAcademicas";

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
  cursadaIntensificacionId?: number | null;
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
  datos: Pick<InscripcionNueva, "estudianteDni" | "cursadaId" | "tipo" | "cursadaIntensificacionId">,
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

/** Datos con los que se crea una inscripción. El estado y la nota final nunca vienen del cliente. */
export type InscripcionNueva = Pick<Inscripcion, "estudianteDni" | "cursadaId" | "tipo" | "fecha"> & {
  cursadaIntensificacionId?: number | null;
};

/** La cursada donde el estudiante efectivamente cursa: la de intensificación, si es una. */
const cursadaCursada = (datos: { tipo: Inscripcion["tipo"]; cursadaId: number; cursadaIntensificacionId?: number | null }) =>
  datos.tipo === "Intensifica" && datos.cursadaIntensificacionId ? datos.cursadaIntensificacionId : datos.cursadaId;

const seSuperponen = (a: { dia: string; horaIni: string; horaFin: string }, b: { dia: string; horaIni: string; horaFin: string }) =>
  a.dia === b.dia && a.horaIni < b.horaFin && b.horaIni < a.horaFin;

/**
 * Reglas de inscripción que antes solo validaba el front (los Oyentes no las sufren):
 * ya inscripto (409), materia ya aprobada, cupo del aula (RN-07), máximo de inscripciones
 * por ciclo (RN-02), máximo de intensificaciones (RN-01), horarios superpuestos (RN-03) y
 * que Recupera/Intensifica exijan una materia pendiente o desaprobada (HU-050).
 */
async function validarReglasInscripcion(datos: InscripcionNueva): Promise<void> {
  const cursadaId = cursadaCursada(datos);
  const [cursada, origen, propias] = await Promise.all([
    prisma.cursada.findUnique({
      where: { id: cursadaId },
      include: { aula: true, bloquesHorarios: true },
    }),
    prisma.cursada.findUnique({ where: { id: datos.cursadaId } }),
    prisma.inscripcion.findMany({
      where: { estudianteDni: datos.estudianteDni },
      include: { cursada: true, cursadaIntensificacion: { include: { bloquesHorarios: true } } },
    }),
  ]);

  if (!cursada || !origen) {
    throw new SolicitudInvalidaError("La cursada no existe");
  }

  if (propias.some((i) => i.cursadaId === datos.cursadaId)) {
    throw new ConflictoError("El estudiante ya está inscripto en esta cursada");
  }

  if (datos.tipo === "Intensifica" && cursada.materiaId !== origen.materiaId) {
    throw new SolicitudInvalidaError("La cursada de intensificación debe ser de la misma materia");
  }

  if (propias.some((i) => i.estado === "Aprobada" && i.cursada.materiaId === origen.materiaId)) {
    throw new ConflictoError("El estudiante ya tiene esta materia aprobada en otra cursada");
  }

  if (datos.tipo === "Oyente") return;

  if (datos.tipo === "Recupera" || datos.tipo === "Intensifica") {
    const pendiente = propias.some(
      (i) =>
        i.cursada.materiaId === origen.materiaId &&
        (i.estado === "Desaprobado" || i.estado === "Libre" || i.estado === "Discontinuo"),
    );
    if (!pendiente) {
      throw new ConflictoError(
        `Para inscribirse como ${datos.tipo} el estudiante debe tener la materia pendiente o desaprobada`,
      );
    }
  }

  const inscriptos = await prisma.inscripcion.count({
    where: {
      tipo: { not: "Oyente" },
      estado: { notIn: ["Discontinuo", "Aprobada"] },
      OR: [{ cursadaId }, { cursadaIntensificacionId: cursadaId }],
    },
  });
  if (inscriptos >= cursada.aula.capacidad) {
    throw new ConflictoError("No hay cupo disponible en el aula de la cursada");
  }

  // Inscripciones del estudiante en el mismo ciclo lectivo que esta cursada.
  const delCiclo = propias.filter((i) => i.cursada.cicloLectivoId === cursada.cicloLectivoId);
  if (delCiclo.length >= MAXIMO_INSCRIPCIONES_POR_CICLO) {
    throw new ConflictoError(`El estudiante alcanzó el máximo de ${MAXIMO_INSCRIPCIONES_POR_CICLO} inscripciones en el ciclo lectivo`);
  }
  if (datos.tipo === "Intensifica" && delCiclo.filter((i) => i.tipo === "Intensifica").length >= MAXIMO_INTENSIFICACIONES_POR_CICLO) {
    throw new ConflictoError(`El estudiante alcanzó el máximo de ${MAXIMO_INTENSIFICACIONES_POR_CICLO} intensificaciones en el ciclo lectivo`);
  }

  // Horarios: se comparan con los de las cursadas donde cursa de forma regular.
  const regulares = propias.filter((i) => i.estado === "Regular" && i.cursada.cicloLectivoId === cursada.cicloLectivoId);
  if (regulares.length > 0) {
    const bloquesRegulares = await prisma.bloqueHorario.findMany({
      where: {
        cursadaId: {
          in: regulares.map((i) => (i.tipo === "Intensifica" && i.cursadaIntensificacionId ? i.cursadaIntensificacionId : i.cursadaId)),
        },
      },
    });
    if (bloquesRegulares.some((b1) => cursada.bloquesHorarios.some((b2) => seSuperponen(b1, b2)))) {
      throw new ConflictoError("El horario se superpone con otra cursada regular del estudiante");
    }
  }
}

export async function create(datos: InscripcionNueva): Promise<Inscripcion> {
  validarIntensificacion(datos);
  await validarEstudianteMatriculado(datos);
  await validarReglasInscripcion(datos);

  const { estudianteDni, cursadaId, tipo, fecha } = datos;
  return prisma.$transaction(async (tx) => {
    const creada = await tx.inscripcion.create({
      data: {
        estudianteDni,
        cursadaId,
        tipo,
        fecha,
        cursadaIntensificacionId: datos.cursadaIntensificacionId ?? null,
        // Toda inscripción nace Regular: los demás estados los fijan las reglas y las acciones.
        estado: "Regular",
        notaFinal: null,
      },
    });
    await recalcularMatricula(estudianteDni, tx);
    return creada;
  });
}

/** Opciones de quien opera: la conducción y el Administrador pueden corregir lo ya cargado. */
export type OpcionesEdicion = { puedeCorregir?: boolean };

/** Datos editables de una inscripción: el estado cambia solo por las acciones (baja, reincorporar, nota final). */
export type InscripcionEditable = Partial<Pick<Inscripcion, "estudianteDni" | "cursadaId" | "tipo" | "fecha" | "notaFinal">> & {
  cursadaIntensificacionId?: number | null;
};

export async function update(
  id: number,
  datos: InscripcionEditable,
  alcance: Alcance = ALCANCE_TOTAL,
  opciones: OpcionesEdicion = {},
): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);

  const actual = await prisma.inscripcion.findUniqueOrThrow({ where: { id } });
  const { notaFinal, ...resto } = datos;

  const final = {
    estudianteDni: resto.estudianteDni ?? actual.estudianteDni,
    cursadaId: resto.cursadaId ?? actual.cursadaId,
    tipo: resto.tipo ?? actual.tipo,
    fecha: resto.fecha ?? actual.fecha,
    cursadaIntensificacionId:
      resto.cursadaIntensificacionId !== undefined ? resto.cursadaIntensificacionId : actual.cursadaIntensificacionId,
  };
  validarIntensificacion(final);

  // Cambiar el estudiante o la cursada es una inscripción nueva: se validan igual que al crearla.
  const cambioDestino =
    final.estudianteDni !== actual.estudianteDni ||
    final.cursadaId !== actual.cursadaId ||
    final.cursadaIntensificacionId !== actual.cursadaIntensificacionId;
  if (cambioDestino) {
    await validarEstudianteMatriculado(final);
  }

  let resultado: Inscripcion = actual;
  if (Object.keys(resto).length > 0) {
    resultado = await prisma.$transaction(async (tx) => {
      const actualizada = await tx.inscripcion.update({ where: { id }, data: resto });
      await recalcularMatricula(actualizada.estudianteDni, tx);
      if (actualizada.estudianteDni !== actual.estudianteDni) await recalcularMatricula(actual.estudianteDni, tx);
      return actualizada;
    });
  }

  if (notaFinal !== undefined) {
    resultado = await registrarNotaFinal(id, notaFinal, ALCANCE_TOTAL, opciones);
  }
  return resultado;
}

/**
 * Carga (o corrige, o borra) la nota final. El estado lo calcula el back con el umbral del tipo
 * (RN-05 y RN-13): 7, o 4 si Intensifica. Exige las condiciones de `evaluarNotaFinal` (409 con el
 * motivo concreto). Una nota ya cargada solo la corrige la conducción o el Administrador.
 * Para el Docente aplica su alcance (404 si no es de sus cursadas).
 */
export async function registrarNotaFinal(
  id: number,
  notaFinal: number | null,
  alcance: Alcance = ALCANCE_TOTAL,
  { puedeCorregir = false }: OpcionesEdicion = {},
): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);

  const inscripcion = await prisma.inscripcion.findUniqueOrThrow({
    where: { id },
    include: rendimientoInclude,
  });

  if (notaFinal === null) {
    if (inscripcion.notaFinal === null) return inscripcion;
    if (!puedeCorregir) {
      throw new ConflictoError("Solo la conducción o el Administrador pueden borrar una nota final ya cargada");
    }
    // Se deshace la nota: vuelve a Regular y la asistencia decide si queda Libre.
    await prisma.inscripcion.update({ where: { id }, data: { notaFinal: null, estado: "Regular" } });
    await recalcularRegularidad(id);
    return prisma.inscripcion.findUniqueOrThrow({ where: { id } });
  }

  if (inscripcion.notaFinal !== null && !puedeCorregir) {
    throw new ConflictoError("La nota final ya está cargada: solo la conducción o el Administrador pueden corregirla");
  }

  // Al corregir, la inscripción ya está Aprobada/Desaprobado: se evalúan las condiciones como si siguiera Regular.
  const habilitacion = evaluarNotaFinal(
    inscripcion.notaFinal !== null ? { ...inscripcion, estado: "Regular" } : inscripcion,
  );
  if (!habilitacion.habilitada) {
    throw new ConflictoError(`No se puede cargar la nota final: ${habilitacion.motivo}`);
  }

  return prisma.inscripcion.update({
    where: { id },
    data: { notaFinal, estado: estadoPorNotaFinal(inscripcion.tipo, notaFinal) },
  });
}

/**
 * Baja de la inscripción (HU-053): pasa a Discontinuo. No se puede dar de baja una inscripción
 * ya Aprobada o Desaprobada. El Docente no llega acá: la ruta exige INSCRIPCIONES.editar.
 */
export async function darDeBaja(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);
  const actual = await prisma.inscripcion.findUniqueOrThrow({ where: { id } });

  if (actual.estado === "Aprobada" || actual.estado === "Desaprobado") {
    throw new ConflictoError(`La inscripción está ${actual.estado}: no se puede dar de baja`);
  }
  if (actual.estado === "Discontinuo") {
    throw new ConflictoError("La inscripción ya está dada de baja");
  }

  return prisma.$transaction(async (tx) => {
    const actualizada = await tx.inscripcion.update({ where: { id }, data: { estado: "Discontinuo" } });
    await recalcularMatricula(actual.estudianteDni, tx);
    return actualizada;
  });
}

/** Reincorpora una inscripción dada de baja (HU-055): Discontinuo -> Regular (la asistencia puede dejarla Libre). */
export async function reincorporar(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);
  const actual = await prisma.inscripcion.findUniqueOrThrow({ where: { id }, include: { estudiante: true } });

  if (actual.estado !== "Discontinuo") {
    throw new ConflictoError("Solo se puede reincorporar una inscripción Discontinua");
  }
  if (!actual.estudiante.activo) {
    throw new ConflictoError("El estudiante está dado de baja: no se puede reincorporar su inscripción");
  }

  await prisma.$transaction(async (tx) => {
    await tx.inscripcion.update({ where: { id }, data: { estado: "Regular" } });
    await recalcularMatricula(actual.estudianteDni, tx);
  });
  await recalcularRegularidad(id);
  return prisma.inscripcion.findUniqueOrThrow({ where: { id } });
}

/**
 * Borrado definitivo (solo Administrador): únicamente si no tiene cargas ni nota final.
 * Si ya tiene historia, corresponde la baja (Discontinuo).
 */
export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Inscripcion> {
  await asegurarEnAlcance(id, alcance);

  const actual = await prisma.inscripcion.findUniqueOrThrow({
    where: { id },
    include: {
      _count: { select: { cargasNumericas: true, cargasValorativas: true, cargasIntensificacion: true } },
    },
  });

  const cargas = actual._count.cargasNumericas + actual._count.cargasValorativas + actual._count.cargasIntensificacion;
  if (cargas > 0 || actual.notaFinal !== null) {
    throw new ConflictoError("La inscripción tiene calificaciones cargadas: no se puede eliminar, corresponde darla de baja");
  }

  return prisma.$transaction(async (tx) => {
    const { _count: _omitido, ...inscripcion } = actual;
    void _omitido;
    await tx.inscripcion.delete({ where: { id } });
    await recalcularMatricula(actual.estudianteDni, tx);
    return inscripcion;
  });
}
