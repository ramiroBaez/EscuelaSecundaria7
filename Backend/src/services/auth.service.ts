import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import {
  ConflictoError,
  NoAutenticadoError,
  NoEncontradoError,
  SolicitudInvalidaError,
} from "../errors/app.error";
import type { PayloadToken, UsuarioAutenticado } from "../types/auth.types";
import type {
  CambiarContrasenia,
  LoginInput,
  PerfilUpdate,
  PreferenciasUpdate,
  RegisterInput,
} from "../validations/auth.validation";

/** Relaciones necesarias para resolver la identidad y los permisos efectivos. */
export const usuarioAuthInclude = {
  personal: true,
  roles: { include: { permisos: true } },
} satisfies Prisma.UsuarioInclude;

export type UsuarioAuth = Prisma.UsuarioGetPayload<{ include: typeof usuarioAuthInclude }>;

/**
 * Proyecta un Usuario de Prisma a su forma pública.
 * NUNCA incluye el campo `contrasenia`.
 */
export function aUsuarioPublico(
  usuario: Omit<UsuarioAuth, "contrasenia" | "contraseniaCambiadaEn">,
): UsuarioAutenticado {
  // Un usuario puede tener varios roles: sus permisos efectivos son la UNIÓN.
  const permisos = [
    ...new Set(usuario.roles.flatMap((rol) => rol.permisos.map((permiso) => permiso.codigo))),
  ];

  return {
    id: usuario.id,
    personalId: usuario.personalId,
    email: usuario.personal.email,
    nombre: usuario.personal.nombre,
    apellido: usuario.personal.apellido,
    roles: usuario.roles.map((rol) => rol.nombre),
    permisos,
    preferencias: {
      temaOscuro: usuario.temaOscuro,
      tamanioTexto: usuario.tamanioTexto,
    },
  };
}

/**
 * Inicia sesión y devuelve el token junto con la identidad del usuario.
 *
 * Usuario no tiene email propio: la identidad se resuelve por
 * Usuario -> Personal (1:1) -> Personal.email (@unique).
 *
 * Errores: 401 credenciales incorrectas | 401 usuario inactivo.
 */
export async function login({ email, contrasenia }: LoginInput) {
  // Mismo mensaje para "no existe" y "contraseña incorrecta": no se revela
  // qué cuentas existen en el sistema.
  const CREDENCIALES_INVALIDAS = "Email o contraseña incorrectos";

  const usuario = await prisma.usuario.findFirst({
    where: { personal: { email } },
    include: usuarioAuthInclude,
    // Único lugar que necesita el hash: se pide explícitamente (ver config/prisma.ts).
    omit: { contrasenia: false },
  });

  if (!usuario) {
    throw new NoAutenticadoError(CREDENCIALES_INVALIDAS);
  }

  const coincide = await bcrypt.compare(contrasenia, usuario.contrasenia);

  if (!coincide) {
    throw new NoAutenticadoError(CREDENCIALES_INVALIDAS);
  }

  // Se comprueba DESPUÉS de validar la contraseña: así el mensaje "usuario
  // inactivo" solo lo ve quien realmente conoce las credenciales.
  // Se exigen activos tanto el Usuario como el Personal: un agente dado de baja
  // en la institución no debe poder operar el sistema.
  if (!usuario.activo || !usuario.personal.activo) {
    throw new NoAutenticadoError("El usuario está inactivo");
  }

  const payload: PayloadToken = {
    usuarioId: usuario.id,
    personalId: usuario.personalId,
    email: usuario.personal.email,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

  return { token, usuario: aUsuarioPublico(usuario) };
}

/**
 * Registra un Usuario para un Personal que YA existe en la institución.
 *
 * Usuario no puede existir sin Personal (la FK personalId es obligatoria y
 * @unique), así que el alta NO crea personas: vincula credenciales a un legajo
 * preexistente. Por eso el endpoint es administrativo y no público.
 *
 * Errores: 400 roles inexistentes | 404 no existe el personal | 409 ya tiene usuario.
 */
export async function register({ email, contrasenia, roles }: RegisterInput) {
  const personal = await prisma.personal.findUnique({
    where: { email },
    include: { usuario: true },
  });

  if (!personal) {
    throw new NoEncontradoError("No existe personal registrado con ese email");
  }

  if (personal.usuario) {
    throw new ConflictoError("Ese personal ya tiene un usuario asignado");
  }

  const nombresUnicos = [...new Set(roles)];
  const rolesEncontrados = await prisma.rol.findMany({
    where: { nombre: { in: nombresUnicos } },
  });

  if (rolesEncontrados.length !== nombresUnicos.length) {
    const encontrados = new Set(rolesEncontrados.map((rol) => rol.nombre));
    const faltantes = nombresUnicos.filter((nombre) => !encontrados.has(nombre));
    throw new SolicitudInvalidaError("Uno o más roles no existen", {
      rolesInexistentes: faltantes,
    });
  }

  const contraseniaHasheada = await bcrypt.hash(contrasenia, env.BCRYPT_ROUNDS);

  const creado = await prisma.usuario.create({
    data: {
      activo: true,
      contrasenia: contraseniaHasheada,
      personal: { connect: { id: personal.id } },
      roles: { connect: rolesEncontrados.map((rol) => ({ id: rol.id })) },
    },
    include: usuarioAuthInclude,
  });

  return aUsuarioPublico(creado);
}

/** Personal del usuario autenticado, con el estado de su cuenta y sus roles. */
export async function obtenerPerfil(usuarioId: number) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    include: {
      personal: {
        include: {
          asignaciones: { include: { bloquesHorarios: true, cursos: true, suplentes: true } },
        },
      },
      roles: { select: { id: true, nombre: true } },
    },
  });

  if (!usuario) {
    throw new NoEncontradoError();
  }

  const { personal, roles } = usuario;
  return { ...personal, usuario: { id: usuario.id, activo: usuario.activo, roles } };
}

/**
 * Actualiza los datos de contacto (email y teléfono) del propio usuario. No pasa
 * por `PUT /api/personal/:id`: cualquier usuario autenticado puede editar SU
 * contacto, pero no los datos de otros ni el resto del legajo.
 */
export async function actualizarPerfil(personalId: number, datos: PerfilUpdate) {
  return prisma.personal.update({ where: { id: personalId }, data: datos });
}

/** Guarda las preferencias visuales del propio usuario. */
export async function actualizarPreferencias(usuarioId: number, datos: PreferenciasUpdate) {
  const actualizado = await prisma.usuario.update({
    where: { id: usuarioId },
    data: datos,
    select: { temaOscuro: true, tamanioTexto: true },
  });
  return actualizado;
}

/** Cambia la contraseña del propio usuario, verificando la actual. */
export async function cambiarContrasenia(
  usuarioId: number,
  { contraseniaActual, contraseniaNueva }: CambiarContrasenia,
): Promise<void> {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    omit: { contrasenia: false },
  });

  if (!usuario) {
    throw new NoEncontradoError();
  }

  if (!(await bcrypt.compare(contraseniaActual, usuario.contrasenia))) {
    throw new SolicitudInvalidaError("La contraseña actual es incorrecta");
  }

  await prisma.usuario.update({
    where: { id: usuarioId },
    data: { contrasenia: await bcrypt.hash(contraseniaNueva, env.BCRYPT_ROUNDS) },
  });
}
