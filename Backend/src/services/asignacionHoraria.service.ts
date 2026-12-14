import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { AsignacionHoraria } from "../types/asignacionHoraria.types";
import { hoyISO } from "../utils/fechas";
import {
  AsignacionesDePersonal,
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
  personalId?: number;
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
async function validarReglas(
  estado: EstadoAsignacion,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<void> {
  if (estado.fechaFin !== null && estado.fechaFin < estado.fechaIni) {
    throw new SolicitudInvalidaError("La fecha de fin no puede ser anterior a la fecha de inicio");
  }

  if (estado.id !== undefined && estado.titularId === estado.id) {
    throw new SolicitudInvalidaError("Una asignación no puede cubrirse a sí misma");
  }

  if (estado.titularId !== null) {
    const titular = await db.asignacionHoraria.findUnique({ where: { id: estado.titularId } });

    if (!titular) {
      throw new SolicitudInvalidaError("La asignación del titular no existe");
    }

    if (titular.situacionRevista === "Suplente") {
      throw new SolicitudInvalidaError("El titular no puede ser a su vez una suplencia");
    }

    const empiezaAntes = estado.fechaIni < titular.fechaIni;
    const terminaDespues =
      titular.fechaFin !== null && (estado.fechaFin === null || estado.fechaFin > titular.fechaFin);

    if (empiezaAntes || terminaDespues) {
      throw new SolicitudInvalidaError("Las fechas de la suplencia deben estar dentro de las del titular");
    }
  }

  if (estado.tipoCargo === "Preceptor") {
    if (estado.cursoIds.length === 0) {
      throw new SolicitudInvalidaError("Un Preceptor debe tener al menos un curso a cargo");
    }
  } else if (estado.cursoIds.length > 0) {
    throw new SolicitudInvalidaError("Solo las asignaciones de Preceptor tienen cursos a cargo");
  }

  if (estado.tipoCargo === "Profesor" && estado.bloqueHorarioIds.length > 0) {
    const bloquesSinCursada = await db.bloqueHorario.count({
      where: { id: { in: estado.bloqueHorarioIds }, cursadaId: null },
    });
    if (bloquesSinCursada > 0) {
      throw new SolicitudInvalidaError("Los bloques horarios de un Profesor deben pertenecer a una cursada");
    }
  }

  if (estado.tipoCargo === "Preceptor") {
    // Otra asignación de Preceptor sobre alguno de estos cursos cuyo período se
    // superpone con este (las fechas son 'AAAA-MM-DD', se comparan como texto).
    const superpuesta = await db.asignacionHoraria.findFirst({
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

/** Una asignación nueva solo puede ser de un personal que existe y está activo. */
async function asegurarPersonalActivo(
  personalId: number,
  db: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<void> {
  const personal = await db.personal.findUnique({ where: { id: personalId }, select: { activo: true } });

  if (!personal) {
    throw new SolicitudInvalidaError("El personal no existe");
  }

  if (!personal.activo) {
    throw new ConflictoError("El personal está dado de baja: no se le pueden asignar cargos");
  }
}

/** Cargos que necesitan un rol en la cuenta para ver lo que tienen asignado. */
const ROL_POR_CARGO: Partial<Record<AsignacionHoraria["tipoCargo"], string>> = {
  Preceptor: "Preceptor",
  Profesor: "Docente",
};

/**
 * Suma a la cuenta del personal los roles de sus cargos sin terminar. Nunca quita
 * roles, y no hace nada si el personal no tiene cuenta.
 */
async function sumarRolesDeCargos(
  personalId: number,
  asignaciones: { tipoCargo: AsignacionHoraria["tipoCargo"]; fechaFin?: string | null }[],
  db: Prisma.TransactionClient,
): Promise<void> {
  const hoy = hoyISO();
  const nombres = asignaciones
    .filter((a) => !a.fechaFin || a.fechaFin >= hoy)
    .flatMap((a) => ROL_POR_CARGO[a.tipoCargo] ?? []);
  if (nombres.length === 0) return;

  const cuenta = await db.usuario.findUnique({ where: { personalId }, select: { id: true } });
  if (!cuenta) return;

  const roles = await db.rol.findMany({ where: { nombre: { in: nombres } }, select: { id: true } });
  if (roles.length === 0) return;

  await db.usuario.update({ where: { id: cuenta.id }, data: { roles: { connect: roles } } });
}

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

  await asegurarPersonalActivo(campos.personalId);
  await validarReglas({
    personalId: campos.personalId,
    tipoCargo: campos.tipoCargo,
    fechaIni: campos.fechaIni,
    fechaFin: campos.fechaFin ?? null,
    titularId: campos.titularId ?? null,
    bloqueHorarioIds,
    cursoIds,
  });

  return prisma.$transaction(async (tx) => {
    const creada = await tx.asignacionHoraria.create({
      data: {
        ...campos,
        bloquesHorarios: { connect: conectarIds(bloqueHorarioIds) },
        cursos: { connect: conectarIds(cursoIds) },
      },
      include: asignacionHorariaListadoInclude,
    });
    await sumarRolesDeCargos(campos.personalId, [campos], tx);
    return creada;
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

  return prisma.$transaction(async (tx) => {
    const actualizada = await tx.asignacionHoraria.update({
      where: { id },
      data: {
        ...campos,
        ...(bloqueHorarioIds ? { bloquesHorarios: { set: conectarIds(bloqueHorarioIds) } } : {}),
        ...(cursoIds ? { cursos: { set: conectarIds(cursoIds) } } : {}),
      },
      include: asignacionHorariaListadoInclude,
    });
    await sumarRolesDeCargos(
      campos.personalId ?? actual.personalId,
      [
        {
          tipoCargo: campos.tipoCargo ?? actual.tipoCargo,
          fechaFin: campos.fechaFin !== undefined ? campos.fechaFin : actual.fechaFin,
        },
      ],
      tx,
    );
    return actualizada;
  });
}

/**
 * Reemplaza todas las asignaciones de un personal (ver `asignacionesDePersonalSchema`).
 * Es transaccional: si una falla, no se aplica ninguna. Primero se borran las que
 * sobran, así las reglas (p. ej. un solo preceptor por curso) se validan contra el
 * estado final y no contra las asignaciones que se están por eliminar.
 */
export async function reemplazarDePersonal(
  personalId: number,
  datos: AsignacionesDePersonal,
): Promise<AsignacionHorariaListado[]> {
  const personal = await prisma.personal.findUnique({
    where: { id: personalId },
    select: { id: true, activo: true },
  });

  if (!personal) {
    throw new NoEncontradoError();
  }

  const existentes = await prisma.asignacionHoraria.findMany({
    where: { personalId },
    select: { id: true },
  });
  const idsExistentes = new Set(existentes.map((asignacion) => asignacion.id));
  const idsRecibidos = datos.asignaciones.flatMap((asignacion) =>
    asignacion.id !== undefined ? [asignacion.id] : [],
  );

  if (idsRecibidos.some((id) => !idsExistentes.has(id))) {
    throw new SolicitudInvalidaError("Alguna asignación no pertenece a este personal");
  }

  if (new Set(idsRecibidos).size !== idsRecibidos.length) {
    throw new SolicitudInvalidaError("Hay asignaciones repetidas en la lista");
  }

  await prisma.$transaction(async (tx) => {
    const aEliminar = [...idsExistentes].filter((id) => !idsRecibidos.includes(id));

    if (aEliminar.length > 0) {
      await tx.asignacionHoraria.deleteMany({ where: { id: { in: aEliminar } } });
    }

    const resultado: AsignacionHoraria[] = [];

    for (const { id, bloqueHorarioIds, cursoIds, ...campos } of datos.asignaciones) {
      if (id !== undefined) {
        const actual = await tx.asignacionHoraria.findUniqueOrThrow({
          where: { id },
          include: { bloquesHorarios: { select: { id: true } }, cursos: { select: { id: true } } },
        });
        const estado = {
          id,
          tipoCargo: campos.tipoCargo,
          fechaIni: campos.fechaIni,
          fechaFin: campos.fechaFin ?? null,
          titularId: campos.titularId !== undefined ? campos.titularId : actual.titularId,
          bloqueHorarioIds: bloqueHorarioIds ?? actual.bloquesHorarios.map((bloque) => bloque.id),
          cursoIds: cursoIds ?? actual.cursos.map((curso) => curso.id),
        };
        await validarReglas(estado, tx);
        resultado.push(
          await tx.asignacionHoraria.update({
            where: { id },
            data: {
              ...campos,
              fechaFin: campos.fechaFin ?? null,
              // La cobertura no se toca si el body no la menciona.
              ...(campos.titularId !== undefined ? { titularId: campos.titularId } : {}),
              bloquesHorarios: { set: conectarIds(estado.bloqueHorarioIds) },
              cursos: { set: conectarIds(estado.cursoIds) },
            },
          }),
        );
      } else {
        const estado = {
          tipoCargo: campos.tipoCargo,
          fechaIni: campos.fechaIni,
          fechaFin: campos.fechaFin ?? null,
          titularId: campos.titularId ?? null,
          bloqueHorarioIds: bloqueHorarioIds ?? [],
          cursoIds: cursoIds ?? [],
        };
        await asegurarPersonalActivo(personalId, tx);
        await validarReglas(estado, tx);
        resultado.push(
          await tx.asignacionHoraria.create({
            data: {
              ...campos,
              personalId,
              fechaFin: campos.fechaFin ?? null,
              titularId: campos.titularId ?? null,
              bloquesHorarios: { connect: conectarIds(estado.bloqueHorarioIds) },
              cursos: { connect: conectarIds(estado.cursoIds) },
            },
          }),
        );
      }
    }

    await sumarRolesDeCargos(personalId, datos.asignaciones, tx);

    return resultado;
  });

  // Se devuelven con bloques y cursos (como el listado), así el front no tiene que volver a pedirlas.
  return prisma.asignacionHoraria.findMany({
    where: { personalId },
    include: asignacionHorariaListadoInclude,
  });
}

export async function remove(id: number): Promise<AsignacionHoraria> {
  return prisma.asignacionHoraria.delete({ where: { id } });
}
