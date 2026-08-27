import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { Usuario } from "../types/usuario.types";

/**
 * Relaciones cargadas en el LISTADO general (getAll):
 * solo la entidad "padre" a la que pertenece.
 */
const usuarioListadoInclude = {
  personal: true,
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
}>;

export type UsuarioDetalle = Prisma.UsuarioGetPayload<{
  include: typeof usuarioDetalleInclude;
}>;

export async function getAll(): Promise<UsuarioListado[]> {
  return prisma.usuario.findMany({ include: usuarioListadoInclude });
}

export async function getById(id: number): Promise<UsuarioDetalle | null> {
  return prisma.usuario.findUnique({ where: { id }, include: usuarioDetalleInclude });
}

export async function create(datos: Omit<Usuario, "id">): Promise<Usuario> {
  return prisma.usuario.create({ data: datos });
}

export async function update(id: number, datos: Omit<Usuario, "id">): Promise<Usuario> {
  return prisma.usuario.update({ where: { id }, data: datos });
}

export async function remove(id: number): Promise<Usuario> {
  return prisma.usuario.delete({ where: { id } });
}
