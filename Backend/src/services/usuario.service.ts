import bcrypt from "bcrypt";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { env } from "../config/env";
import type { UsuarioUpdate } from "../validations/usuario.validation";

/**
 * El hash de la contraseña nunca sale del backend: se omite en las cuatro
 * operaciones que devuelven un Usuario. Solo auth.service lo lee, para
 * compararlo con bcrypt en el login.
 */
const usuarioOmit = { contrasenia: true } satisfies Prisma.UsuarioOmit;

/** Lo que además omite el cliente globalmente (config/prisma.ts), para que los tipos lo reflejen. */
type OmitPublico = typeof usuarioOmit & { contraseniaCambiadaEn: true };

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const usuarioListadoInclude = {
  personal: true,
  roles: true,
} satisfies Prisma.UsuarioInclude;

/**
 * Relaciones cargadas en el DETALLE (getById):
 * padre + roles asignados (N:M).
 */
const usuarioDetalleInclude = {
  personal: true,
  roles: true,
} satisfies Prisma.UsuarioInclude;

export type UsuarioListado = Prisma.UsuarioGetPayload<{
  include: typeof usuarioListadoInclude;
  omit: OmitPublico;
}>;

export type UsuarioDetalle = Prisma.UsuarioGetPayload<{
  include: typeof usuarioDetalleInclude;
  omit: OmitPublico;
}>;

export type UsuarioPublico = Prisma.UsuarioGetPayload<{ omit: OmitPublico }>;

export async function getAll(): Promise<UsuarioListado[]> {
  return prisma.usuario.findMany({ include: usuarioListadoInclude, omit: usuarioOmit });
}

export async function getById(id: number): Promise<UsuarioDetalle> {
  const dato = await prisma.usuario.findUnique({
    where: { id },
    include: usuarioDetalleInclude,
    omit: usuarioOmit,
  });

  if (!dato) {
    throw new NoEncontradoError();
  }

  return dato;
}

const ROL_ADMINISTRADOR = "Administrador";

/**
 * Corta con 409 si el cambio deja al sistema sin ningún Administrador activo.
 * `sigueActivo` y `sigueAdministrador` describen cómo queda el usuario DESPUÉS del cambio.
 */
export async function asegurarOtroAdministrador(
  id: number,
  sigueActivo: boolean,
  sigueAdministrador: boolean,
): Promise<void> {
  const actual = await prisma.usuario.findUnique({ where: { id }, include: { roles: true } });

  if (!actual) {
    throw new NoEncontradoError();
  }

  const eraAdministradorActivo =
    actual.activo && actual.roles.some((rol) => rol.nombre === ROL_ADMINISTRADOR);

  if (!eraAdministradorActivo || (sigueActivo && sigueAdministrador)) {
    return;
  }

  const otros = await prisma.usuario.count({
    where: { id: { not: id }, activo: true, roles: { some: { nombre: ROL_ADMINISTRADOR } } },
  });

  if (otros === 0) {
    throw new ConflictoError("No se puede dejar el sistema sin un Administrador activo");
  }
}

export async function update(id: number, datos: UsuarioUpdate): Promise<UsuarioListado> {
  const { rolIds, contrasenia, activo } = datos;

  let rolesNuevos: { id: number; nombre: string }[] | undefined;

  if (rolIds) {
    const idsUnicos = [...new Set(rolIds)];
    rolesNuevos = await prisma.rol.findMany({ where: { id: { in: idsUnicos } } });

    if (rolesNuevos.length !== idsUnicos.length) {
      throw new SolicitudInvalidaError("Uno o más roles no existen");
    }
  }

  const existente = await prisma.usuario.findUnique({ where: { id }, include: { roles: true } });

  if (!existente) {
    throw new NoEncontradoError();
  }

  await asegurarOtroAdministrador(
    id,
    activo ?? existente.activo,
    rolesNuevos
      ? rolesNuevos.some((rol) => rol.nombre === ROL_ADMINISTRADOR)
      : existente.roles.some((rol) => rol.nombre === ROL_ADMINISTRADOR),
  );

  return prisma.usuario.update({
    where: { id },
    data: {
      ...(activo !== undefined ? { activo } : {}),
      // Solo se re-hashea si el body trae una contraseña nueva.
      ...(contrasenia ? { contrasenia: await bcrypt.hash(contrasenia, env.BCRYPT_ROUNDS) } : {}),
      ...(rolesNuevos ? { roles: { set: rolesNuevos.map((rol) => ({ id: rol.id })) } } : {}),
    },
    omit: usuarioOmit,
    include: usuarioListadoInclude,
  });
}

/** Baja lógica: marca el usuario como inactivo sin borrarlo. */
export async function desactivar(id: number): Promise<UsuarioListado> {
  await asegurarOtroAdministrador(id, false, true);
  return prisma.usuario.update({
    where: { id },
    data: { activo: false },
    omit: usuarioOmit,
    include: usuarioListadoInclude,
  });
}

export async function remove(id: number): Promise<UsuarioListado> {
  await asegurarOtroAdministrador(id, false, false);
  return prisma.usuario.delete({ where: { id }, omit: usuarioOmit, include: usuarioListadoInclude });
}
