import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { ConflictoError, NoAutenticadoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { login, register } from "./auth.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const personalFindUnique = vi.mocked(prisma.personal.findUnique);
const rolFindMany = vi.mocked(prisma.rol.findMany);
const usuarioCreate = vi.mocked(prisma.usuario.create);
const usuarioFindFirst = vi.mocked(prisma.usuario.findFirst);

beforeEach(() => {
  personalFindUnique.mockReset().mockResolvedValue(null);
  rolFindMany.mockReset().mockResolvedValue([]);
  usuarioCreate.mockReset();
  usuarioFindFirst.mockReset().mockResolvedValue(null);
});

describe("auth.service — register", () => {
  it("lanza NoEncontradoError (404) si el personal no existe", async () => {
    personalFindUnique.mockResolvedValue(null);

    await expect(
      register({ email: "noexiste@ees7.edu.ar", contrasenia: "Clave1234", roles: ["Docente"] }),
    ).rejects.toThrow(new NoEncontradoError("No existe personal registrado con ese email"));
    expect(usuarioCreate).not.toHaveBeenCalled();
  });

  it("lanza ConflictoError (409) si el personal ya tiene usuario", async () => {
    personalFindUnique.mockResolvedValue({
      id: 1,
      email: "docente@ees7.edu.ar",
      usuario: { id: 99 },
    } as never);

    await expect(
      register({ email: "docente@ees7.edu.ar", contrasenia: "Clave1234", roles: ["Docente"] }),
    ).rejects.toThrow(ConflictoError);
    expect(usuarioCreate).not.toHaveBeenCalled();
  });

  it("lanza SolicitudInvalidaError (400) con detalles.rolesInexistentes si algún rol no existe", async () => {
    personalFindUnique.mockResolvedValue({
      id: 1,
      email: "docente@ees7.edu.ar",
      usuario: null,
    } as never);
    rolFindMany.mockResolvedValue([{ id: 1, nombre: "Docente" }] as never);

    let capturado: unknown;
    try {
      await register({
        email: "docente@ees7.edu.ar",
        contrasenia: "Clave1234",
        roles: ["Docente", "Fantasma", "Inventado"],
      });
    } catch (err) {
      capturado = err;
    }

    expect(capturado).toBeInstanceOf(SolicitudInvalidaError);
    expect((capturado as SolicitudInvalidaError).detalles).toEqual({
      rolesInexistentes: ["Fantasma", "Inventado"],
    });
    expect(usuarioCreate).not.toHaveBeenCalled();
  });

  it("deduplica roles repetidos antes de consultar Prisma", async () => {
    personalFindUnique.mockResolvedValue({
      id: 3,
      email: "docente@ees7.edu.ar",
      usuario: null,
    } as never);
    rolFindMany.mockResolvedValue([{ id: 1, nombre: "Docente" }] as never);
    usuarioCreate.mockResolvedValue({
      id: 10,
      personalId: 3,
      activo: true,
      personal: { email: "docente@ees7.edu.ar", nombre: "Ana", apellido: "Pérez" },
      roles: [{ nombre: "Docente", permisos: [{ codigo: "p1" }] }],
    } as never);

    await register({
      email: "docente@ees7.edu.ar",
      contrasenia: "Clave1234",
      roles: ["Docente", "Docente"],
    });

    expect(rolFindMany).toHaveBeenCalledWith({
      where: { nombre: { in: ["Docente"] } },
    });
  });

  it("hashea la contraseña, crea el usuario activo y devuelve la forma pública sin contrasenia", async () => {
    personalFindUnique.mockResolvedValue({
      id: 3,
      email: "docente@ees7.edu.ar",
      usuario: null,
    } as never);
    rolFindMany.mockResolvedValue([
      { id: 1, nombre: "Docente" },
      { id: 2, nombre: "Preceptor" },
    ] as never);
    usuarioCreate.mockResolvedValue({
      id: 10,
      personalId: 3,
      activo: true,
      contrasenia: "hash-en-db",
      temaOscuro: false,
      tamanioTexto: "normal",
      personal: { email: "docente@ees7.edu.ar", nombre: "Ana", apellido: "Pérez" },
      roles: [
        { nombre: "Docente", permisos: [{ codigo: "p1" }] },
        { nombre: "Preceptor", permisos: [{ codigo: "p2" }, { codigo: "p1" }] },
      ],
    } as never);

    const respuesta = await register({
      email: "docente@ees7.edu.ar",
      contrasenia: "ClaveSegura1",
      roles: ["Docente", "Preceptor"],
    });

    const argCreate = usuarioCreate.mock.calls[0][0];
    expect(argCreate.data.activo).toBe(true);
    expect(argCreate.data.contrasenia).not.toBe("ClaveSegura1");
    expect(await bcrypt.compare("ClaveSegura1", argCreate.data.contrasenia)).toBe(true);
    expect(argCreate.data.personal).toEqual({ connect: { id: 3 } });
    expect(argCreate.data.roles).toEqual({ connect: [{ id: 1 }, { id: 2 }] });

    expect(respuesta).toEqual({
      id: 10,
      personalId: 3,
      email: "docente@ees7.edu.ar",
      nombre: "Ana",
      apellido: "Pérez",
      roles: ["Docente", "Preceptor"],
      permisos: ["p1", "p2"],
      preferencias: { temaOscuro: false, tamanioTexto: "normal" },
    });
    expect(respuesta).not.toHaveProperty("contrasenia");
  });
});

describe("auth.service — login", () => {
  it("genera un token JWT con usuarioId, personalId, email y expiración según JWT_EXPIRES_IN", async () => {
    const hash = await bcrypt.hash("Clave1234", env.BCRYPT_ROUNDS);
    usuarioFindFirst.mockResolvedValue({
      id: 7,
      personalId: 15,
      activo: true,
      contrasenia: hash,
      personal: { email: "ana@ees7.edu.ar", nombre: "Ana", apellido: "Díaz", activo: true },
      roles: [{ nombre: "Administrador", permisos: [{ codigo: "p100" }] }],
    } as never);

    const { token, usuario } = await login({ email: "ana@ees7.edu.ar", contrasenia: "Clave1234" });
    const decodificado = jwt.decode(token) as jwt.JwtPayload;

    expect(decodificado).toMatchObject({
      usuarioId: 7,
      personalId: 15,
      email: "ana@ees7.edu.ar",
    });
    expect(typeof decodificado.exp).toBe("number");
    expect(typeof decodificado.iat).toBe("number");
    expect(decodificado.exp! - decodificado.iat!).toBeGreaterThan(0);
    expect(usuario).not.toHaveProperty("contrasenia");
  });

  it("rechaza con 401 si el usuario o el personal está inactivo", async () => {
    const hash = await bcrypt.hash("Clave1234", env.BCRYPT_ROUNDS);
    usuarioFindFirst.mockResolvedValue({
      id: 7,
      personalId: 15,
      activo: true,
      contrasenia: hash,
      personal: { email: "ana@ees7.edu.ar", nombre: "Ana", apellido: "Díaz", activo: false },
      roles: [],
    } as never);

    await expect(
      login({ email: "ana@ees7.edu.ar", contrasenia: "Clave1234" }),
    ).rejects.toThrow(new NoAutenticadoError("El usuario está inactivo"));
  });
});
