import { vi } from "vitest";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { PERMISOS_POR_ROL } from "../constants/roles";

/** Token real firmado con el secreto de test (ver `test.env` en vitest.config.mts). */
export function firmarToken(usuarioId = 1, opciones: jwt.SignOptions = { expiresIn: "1h" }) {
  return jwt.sign(
    { usuarioId, personalId: usuarioId, email: `usuario${usuarioId}@ees7.edu.ar` },
    env.JWT_SECRET,
    opciones,
  );
}

/**
 * Lo que devolvería `prisma.usuario.findUnique` (con personal y roles.permisos)
 * para un usuario activo que tiene un único rol. Los permisos salen de
 * `PERMISOS_POR_ROL`, así el test ejercita `constants/roles` + `authorize` + las rutas.
 */
export function usuarioDeRol(nombreRol: string, sobrescribir: Record<string, unknown> = {}) {
  return {
    id: 1,
    personalId: 1,
    activo: true,
    personal: {
      email: "usuario1@ees7.edu.ar",
      nombre: "Usuario",
      apellido: "De Prueba",
      activo: true,
    },
    roles: [
      {
        nombre: nombreRol,
        permisos: PERMISOS_POR_ROL[nombreRol].map((codigo) => ({ codigo })),
      },
    ],
    ...sobrescribir,
  };
}

/**
 * Prisma falso para tests sin base de datos. Solo `usuario.findUnique` (lo que
 * usa `authenticate`) es un mock configurable; cualquier otro modelo responde a
 * cualquier método con una promesa que resuelve `[]`.
 *
 * Se usa desde el test así (el `vi.mock` literal va en cada archivo de test):
 *   vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());
 */
export function crearModuloPrismaFalso() {
  const usuario = { findUnique: vi.fn() };

  const modeloGenerico = new Proxy(
    {},
    {
      get: (_objetivo, propiedad) =>
        propiedad === "then" ? undefined : vi.fn().mockResolvedValue([]),
    },
  );

  const prisma = new Proxy({ usuario } as Record<string | symbol, unknown>, {
    get: (objetivo, propiedad) => (propiedad in objetivo ? objetivo[propiedad] : modeloGenerico),
  });

  return { prisma };
}
