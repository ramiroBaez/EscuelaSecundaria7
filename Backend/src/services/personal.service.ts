import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import bcrypt from "bcrypt";
import { env } from "../config/env";
import { NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { Personal } from "../types/personal.types";
import type { PersonalCreate } from "../validations/personal.validation";
import { asegurarOtroAdministrador } from "./usuario.service";

/**
 * Personal no pertenece a ninguna entidad "padre": el listado no requiere include.
 */
const personalListadoInclude = {
  // Estado de la cuenta, para que el front no tenga que pedir `/usuarios` (que la conducción no puede ver).
  usuario: { select: { id: true, activo: true } },
} satisfies Prisma.PersonalInclude;

export type PersonalListado = Prisma.PersonalGetPayload<{ include: typeof personalListadoInclude }>;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * asignaciones horarias, mesas de examen (1:N) y usuario (1:1 opcional).
 */
const personalDetalleInclude = {
  asignaciones: true,
  mesasDeExamen: true,
  // Solo lo que necesita el front para mostrar el estado de la cuenta (nunca la contraseña).
  usuario: { select: { id: true, activo: true, roles: { select: { id: true, nombre: true } } } },
} satisfies Prisma.PersonalInclude;

export type PersonalDetalle = Prisma.PersonalGetPayload<{
  include: typeof personalDetalleInclude;
}>;

export async function getAll(): Promise<PersonalListado[]> {
  return prisma.personal.findMany({ include: personalListadoInclude });
}

export async function getById(id: number): Promise<PersonalDetalle> {
  const dato = await prisma.personal.findUnique({ where: { id }, include: personalDetalleInclude });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

/**
 * Alta de personal. Con `usuario`, crea la cuenta con sus roles en la MISMA
 * operación (un único `create` anidado de Prisma: o se crea todo o nada).
 */
export async function create(datos: PersonalCreate): Promise<Personal> {
  const { usuario, ...campos } = datos;

  if (!usuario) {
    return prisma.personal.create({ data: campos });
  }

  const rolIds = [...new Set(usuario.rolIds)];
  const roles = await prisma.rol.findMany({ where: { id: { in: rolIds } }, select: { id: true } });

  if (roles.length !== rolIds.length) {
    throw new SolicitudInvalidaError("Uno o más roles no existen");
  }

  return prisma.personal.create({
    data: {
      ...campos,
      usuario: {
        create: {
          activo: true,
          contrasenia: await bcrypt.hash(usuario.contrasenia, env.BCRYPT_ROUNDS),
          roles: { connect: rolIds.map((id) => ({ id })) },
        },
      },
    },
  });
}

export async function update(id: number, datos: Omit<Personal, "id">): Promise<Personal> {
  return prisma.personal.update({ where: { id }, data: datos });
}

/** Baja logica: marca la fila como inactiva sin borrarla del historial. */
export async function desactivar(id: number): Promise<Personal> {
  const existente = await prisma.personal.findUnique({
    where: { id },
    select: { usuario: { select: { id: true } } },
  });

  if (!existente) {
    throw new NoEncontradoError();
  }

  // Dar de baja al personal desactiva también su cuenta, en la misma transacción:
  // si no, un agente dado de baja podría seguir operando (el login lo bloquea,
  // pero el estado de la cuenta tiene que coincidir).
  if (existente.usuario) {
    await asegurarOtroAdministrador(existente.usuario.id, false, true);
  }

  const [personal] = await prisma.$transaction([
    prisma.personal.update({ where: { id }, data: { activo: false } }),
    ...(existente.usuario
      ? [prisma.usuario.update({ where: { id: existente.usuario.id }, data: { activo: false } })]
      : []),
  ]);

  return personal;
}

export async function remove(id: number): Promise<Personal> {
  return prisma.personal.delete({ where: { id } });
}
