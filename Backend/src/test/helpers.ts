import { vi } from "vitest";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { PERMISOS_POR_ROL } from "../constants/roles";
import type { UsuarioAutenticado } from "../types/auth.types";

/** Token real firmado con el secreto de test (ver `test.env` en vitest.config.mts). */
export function firmarToken(usuarioId = 1, opciones: jwt.SignOptions = { expiresIn: "1h" }) {
  return jwt.sign(
    { usuarioId, personalId: usuarioId, email: `usuario${usuarioId}@ees7.edu.ar` },
    env.JWT_SECRET,
    opciones,
  );
}

/**
 * Devuelve un `UsuarioAutenticado` listo para pasarle a los services y
 * `alcanceDe()` en tests sin base de datos.
 */
export function usuarioAutenticado(
  nombreRol: string,
  sobrescribir: Partial<UsuarioAutenticado> = {},
): UsuarioAutenticado {
  return {
    id: 1,
    personalId: 1,
    email: "usuario1@ees7.edu.ar",
    nombre: "Usuario",
    apellido: "De Prueba",
    roles: [nombreRol],
    permisos: [...(PERMISOS_POR_ROL[nombreRol] ?? [])],
    preferencias: { temaOscuro: false, tamanioTexto: "normal" },
    ...sobrescribir,
  };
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
    temaOscuro: false,
    tamanioTexto: "normal",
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
 * Crea un mock de modelo Prisma con `vi.fn()` por método CRUD estándar.
 * Por defecto cada método resuelve `[]` (útil para listados en rutas genéricas)
 * y puede reconfigurarse por test con `.mockResolvedValue(...)`.
 */
export function prismaMockDeModelo() {
  return {
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    findUniqueOrThrow: vi.fn().mockResolvedValue({}),
    findFirst: vi.fn().mockResolvedValue(null),
    findFirstOrThrow: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    createMany: vi.fn().mockResolvedValue({ count: 0 }),
    createManyAndReturn: vi.fn().mockResolvedValue([]),
    update: vi.fn().mockResolvedValue({}),
    updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    upsert: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    count: vi.fn().mockResolvedValue(0),
    aggregate: vi.fn().mockResolvedValue({}),
  };
}

/**
 * Prisma falso para tests sin base de datos. Cada modelo accedido devuelve un
 * conjunto estable de `vi.fn()` configurables por test, y `$transaction`
 * soporta tanto callbacks `tx => ...` (pasando el mismo `prisma` falso) como
 * arrays de promesas.
 *
 * Se usa desde el test así (el `vi.mock` literal va en cada archivo de test):
 *   vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());
 */
export function crearModuloPrismaFalso() {
  const modelos = new Map<string | symbol, ReturnType<typeof prismaMockDeModelo>>();

  const obtenerModelo = (nombre: string | symbol) => {
    let mock = modelos.get(nombre);
    if (!mock) {
      mock = prismaMockDeModelo();
      modelos.set(nombre, mock);
    }
    return mock;
  };

  const prisma = new Proxy(
    {
      $transaction: vi.fn(),
      $disconnect: vi.fn().mockResolvedValue(undefined),
    } as Record<string | symbol, unknown>,
    {
      get: (objetivo, propiedad) => {
        if (propiedad === "then") return undefined;
        if (propiedad in objetivo) return objetivo[propiedad];
        return obtenerModelo(propiedad);
      },
    },
  );

  (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
    async (arg: ((tx: typeof prisma) => Promise<unknown>) | Promise<unknown>[]) => {
      if (typeof arg === "function") return arg(prisma);
      return Promise.all(arg);
    },
  );

  return { prisma };
}
