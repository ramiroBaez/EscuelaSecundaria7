import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ALCANCE_TOTAL, filtroEstudiante, type Alcance } from "./alcance.service";
import { NoEncontradoError } from "../errors/app.error";
import { Estudiante } from "../types/estudiante.types";
import { EstudianteCreate, EstudianteUpdate } from "../validations/estudiante.validation";
import { DomicilioCreate } from "../validations/domicilio.validation";
import { calcularEdad } from "../utils/fechas";

/**
 * Relaciones cargadas en el LISTADO general (getAll): el domicilio, su única
 * entidad "padre".
 */
const estudianteListadoInclude = {
  domicilio: true,
  contactosEmergencia: true,
} satisfies Prisma.EstudianteInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * el domicilio + todas las listas de hijos (1:N).
 */
const estudianteDetalleInclude = {
  domicilio: true,
  asistencias: true,
  contactosEmergencia: true,
  inscripciones: true,
  inscripcionesMesa: true,
  matriculas: true,
} satisfies Prisma.EstudianteInclude;

export type EstudianteListado = Prisma.EstudianteGetPayload<{
  include: typeof estudianteListadoInclude;
}>;

export type EstudianteDetalle = Prisma.EstudianteGetPayload<{
  include: typeof estudianteDetalleInclude;
}>;

type Transaccion = Prisma.TransactionClient;

/**
 * Corta con 404 si la fila no existe o queda fuera del alcance del usuario.
 *
 * Se responde 404 y no 403 a proposito: a alguien que no deberia ver la fila no
 * se le confirma que exista.
 */
async function asegurarEnAlcance(id: number, alcance: Alcance): Promise<void> {
  const enAlcance = await prisma.estudiante.findFirst({
    where: { id, ...filtroEstudiante(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

/**
 * Devuelve el id del domicilio con esa calle y número, creándolo si no existe.
 * Así los hermanos que viven juntos comparten el mismo Domicilio.
 */
async function resolverDomicilio(tx: Transaccion, domicilio: DomicilioCreate): Promise<number> {
  // "Calle 25", "calle 25" y "CALLE  25" son la misma dirección: se compara sin
  // distinguir mayúsculas ni espacios.
  const clave = (calle: string) => calle.toLowerCase().replace(/\s+/g, "");
  const candidatos = await tx.domicilio.findMany({
    where: { numero: domicilio.numero },
    select: { id: true, calle: true },
  });
  const existente = candidatos.find((candidato) => clave(candidato.calle) === clave(domicilio.calle));
  if (existente) return existente.id;

  const creado = await tx.domicilio.create({
    data: { ...domicilio, calle: domicilio.calle.trim().replace(/\s+/g, " ") },
    select: { id: true },
  });
  return creado.id;
}

/** Borra el domicilio si ya no vive ningún estudiante en él. */
async function borrarDomicilioSiQuedoVacio(tx: Transaccion, domicilioId: number): Promise<void> {
  const habitantes = await tx.estudiante.count({ where: { domicilioId } });
  if (habitantes === 0) {
    await tx.domicilio.delete({ where: { id: domicilioId } });
  }
}

/**
 * Los contactos de emergencia son datos personales de terceros: solo los recibe quien tiene
 * permiso de verlos (CONTACTOS_EMERGENCIA.ver). Al resto se le devuelven vacíos.
 */
function ocultarContactos<T extends { contactosEmergencia: unknown[] }>(estudiante: T, verContactos: boolean): T {
  return verContactos ? estudiante : { ...estudiante, contactosEmergencia: [] };
}

export async function getAll(
  alcance: Alcance = ALCANCE_TOTAL,
  verContactos = true,
): Promise<EstudianteListado[]> {
  const datos = await prisma.estudiante.findMany({ where: filtroEstudiante(alcance), include: estudianteListadoInclude });
  return datos.map((estudiante) => ocultarContactos(estudiante, verContactos));
}

export async function getById(
  id: number,
  alcance: Alcance = ALCANCE_TOTAL,
  verContactos = true,
): Promise<EstudianteDetalle> {
  const dato = await prisma.estudiante.findFirst({
    where: { id, ...filtroEstudiante(alcance) },
    include: estudianteDetalleInclude,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return ocultarContactos(dato, verContactos);
}

/** Alta del estudiante junto con su domicilio y sus contactos de emergencia (al menos uno). */
export async function create(datos: EstudianteCreate): Promise<EstudianteDetalle> {
  const { domicilio, contactosEmergencia, ...campos } = datos;

  return prisma.$transaction(async (tx) => {
    const domicilioId = await resolverDomicilio(tx, domicilio);

    return tx.estudiante.create({
      data: {
        ...campos,
        // Todo estudiante nace Regular: los demás estados los fija el sistema.
        estado: "Regular",
        edad: calcularEdad(campos.fechaNacimiento),
        domicilioId,
        contactosEmergencia: {
          create: contactosEmergencia.map((contacto) => ({ ...contacto, activo: true })),
        },
      },
      include: estudianteDetalleInclude,
    });
  });
}

/**
 * Edición del estudiante. Si llega `domicilio`, se reasigna (reutilizando uno
 * existente si coincide). Si llegan `contactosEmergencia`, reemplazan a los
 * activos: los anteriores se dan de baja lógica.
 */
export async function update(
  id: number,
  datos: EstudianteUpdate,
  alcance: Alcance = ALCANCE_TOTAL,
): Promise<EstudianteDetalle> {
  await asegurarEnAlcance(id, alcance);
  const { domicilio, contactosEmergencia, ...campos } = datos;

  return prisma.$transaction(async (tx) => {
    const actual = await tx.estudiante.findUniqueOrThrow({ where: { id }, select: { domicilioId: true } });
    const domicilioId = domicilio ? await resolverDomicilio(tx, domicilio) : actual.domicilioId;

    const actualizado = await tx.estudiante.update({
      where: { id },
      data: {
        ...campos,
        // La edad se deriva siempre de la fecha de nacimiento.
        ...(campos.fechaNacimiento ? { edad: calcularEdad(campos.fechaNacimiento) } : {}),
        domicilioId,
      },
      include: estudianteDetalleInclude,
    });

    if (domicilioId !== actual.domicilioId) {
      await borrarDomicilioSiQuedoVacio(tx, actual.domicilioId);
    }

    if (contactosEmergencia) {
      await tx.contactoEmergencia.updateMany({
        where: { estudianteDni: actualizado.dni, activo: true },
        data: { activo: false },
      });
      await tx.contactoEmergencia.createMany({
        data: contactosEmergencia.map((contacto) => ({
          ...contacto,
          estudianteDni: actualizado.dni,
          activo: true,
        })),
      });
      return tx.estudiante.findUniqueOrThrow({ where: { id }, include: estudianteDetalleInclude });
    }

    return actualizado;
  });
}

/**
 * Baja logica (HU-010): marca la fila como inactiva sin borrarla del historial y, en la misma
 * transaccion, pasa a Discontinuo sus inscripciones vigentes (Regular o Libre).
 */
export async function desactivar(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Estudiante> {
  await asegurarEnAlcance(id, alcance);

  return prisma.$transaction(async (tx) => {
    const estudiante = await tx.estudiante.update({ where: { id }, data: { activo: false } });
    await tx.inscripcion.updateMany({
      where: { estudianteDni: estudiante.dni, estado: { in: ["Regular", "Libre"] } },
      data: { estado: "Discontinuo" },
    });
    return estudiante;
  });
}

export async function remove(id: number, alcance: Alcance = ALCANCE_TOTAL): Promise<Estudiante> {
  await asegurarEnAlcance(id, alcance);

  return prisma.$transaction(async (tx) => {
    const eliminado = await tx.estudiante.delete({ where: { id } });
    await borrarDomicilioSiQuedoVacio(tx, eliminado.domicilioId);
    return eliminado;
  });
}
