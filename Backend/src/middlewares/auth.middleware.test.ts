import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { authenticate, authorize } from "./auth.middleware";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { NoAutenticadoError, NoAutorizadoError } from "../errors/app.error";
import type { UsuarioAutenticado } from "../types/auth.types";

// auth.middleware importa el cliente de Prisma: se reemplaza para no instanciar
// el adaptador de PostgreSQL ni conectar a ninguna base.
vi.mock("../config/prisma", () => ({
  prisma: { usuario: { findUnique: vi.fn() } },
}));

function usuarioConPermisos(...permisos: string[]): UsuarioAutenticado {
  return {
    id: 1,
    personalId: 1,
    email: "test@ees7.edu.ar",
    nombre: "Test",
    apellido: "Usuario",
    roles: ["Docente"],
    permisos,
    preferencias: { temaOscuro: false, tamanioTexto: "normal" },
  };
}

function mocks(req: Partial<Request> = {}) {
  const res = {} as Response;
  const next = vi.fn() as unknown as NextFunction;
  return { req: req as Request, res, next };
}

describe("authorize", () => {
  it("deja pasar al usuario que tiene el permiso (next sin argumentos)", () => {
    const { req, res, next } = mocks({ usuario: usuarioConPermisos("p41") });

    authorize("p41")(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it("corta con NoAutorizadoError (403) si le falta el permiso", () => {
    const { req, res, next } = mocks({ usuario: usuarioConPermisos("p1") });

    authorize("p41")(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(expect.any(NoAutorizadoError));
    const error = vi.mocked(next).mock.calls[0][0] as unknown as NoAutorizadoError;
    expect(error.estado).toBe(403);
    expect(error.message).toBe("No tenés permiso para realizar esta acción");
  });

  it("corta con NoAutenticadoError (401) si no hay req.usuario", () => {
    const { req, res, next } = mocks();

    authorize("p41")(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(expect.any(NoAutenticadoError));
    const error = vi.mocked(next).mock.calls[0][0] as unknown as NoAutenticadoError;
    expect(error.estado).toBe(401);
  });

  it("alcanza con tener al menos uno de los permisos pedidos (OR)", () => {
    const { req, res, next } = mocks({ usuario: usuarioConPermisos("p2") });

    authorize("p1", "p2")(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("rechaza si no tiene ninguno de los permisos pedidos", () => {
    const { req, res, next } = mocks({ usuario: usuarioConPermisos("p3") });

    authorize("p1", "p2")(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NoAutorizadoError));
  });

  it("un usuario multi-rol pasa con un permiso que viene de cualquiera de sus roles", () => {
    // permisos = unión de los permisos de sus roles (ya resuelta por authenticate)
    const usuario = { ...usuarioConPermisos("p1", "p37"), roles: ["Docente", "Preceptor"] };
    const { req, res, next } = mocks({ usuario });

    authorize("p37")(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("un usuario sin permisos no pasa nunca", () => {
    const { req, res, next } = mocks({ usuario: usuarioConPermisos() });

    authorize("p1")(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(NoAutorizadoError));
  });
});

describe("authenticate", () => {
  const findUnique = vi.mocked(prisma.usuario.findUnique);

  function firmar(opciones: jwt.SignOptions = { expiresIn: "1h" }, secreto = env.JWT_SECRET) {
    return jwt.sign({ usuarioId: 7, personalId: 7, email: "x@ees7.edu.ar" }, secreto, opciones);
  }

  function conToken(token?: string) {
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    return mocks({ headers } as Partial<Request>);
  }

  // Lo que devolvería prisma.usuario.findUnique (con include de personal y roles.permisos)
  function usuarioDeBase(sobrescribir: Record<string, unknown> = {}) {
    return {
      id: 7,
      personalId: 7,
      activo: true,
      temaOscuro: false,
      tamanioTexto: "normal",
      personal: { email: "x@ees7.edu.ar", nombre: "Laura", apellido: "Fernández", activo: true },
      roles: [{ nombre: "Docente", permisos: [{ codigo: "p37" }] }],
      ...sobrescribir,
    } as unknown as Awaited<ReturnType<typeof prisma.usuario.findUnique>>;
  }

  beforeEach(() => {
    findUnique.mockReset();
  });

  it("con token válido y usuario activo completa req.usuario y llama next()", async () => {
    findUnique.mockResolvedValue(usuarioDeBase());
    const { req, res, next } = conToken(firmar());

    await authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
    expect(req.usuario).toEqual({
      id: 7,
      personalId: 7,
      email: "x@ees7.edu.ar",
      nombre: "Laura",
      apellido: "Fernández",
      roles: ["Docente"],
      permisos: ["p37"],
      preferencias: { temaOscuro: false, tamanioTexto: "normal" },
    });
  });

  it("sin encabezado Authorization rechaza con 'Falta el token de autenticación'", async () => {
    const { req, res, next } = conToken();

    await expect(authenticate(req, res, next)).rejects.toThrow("Falta el token de autenticación");
    expect(next).not.toHaveBeenCalled();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("un encabezado sin prefijo Bearer se trata como token ausente", async () => {
    const { req, res, next } = mocks({ headers: { authorization: firmar() } } as Partial<Request>);

    await expect(authenticate(req, res, next)).rejects.toThrow("Falta el token de autenticación");
  });

  it("token vencido rechaza con 'Token inválido o expirado' sin tocar la base", async () => {
    const { req, res, next } = conToken(firmar({ expiresIn: "-1s" }));

    await expect(authenticate(req, res, next)).rejects.toThrow("Token inválido o expirado");
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("token firmado con otro secreto rechaza con 'Token inválido o expirado'", async () => {
    const { req, res, next } = conToken(firmar({ expiresIn: "1h" }, "otro-secreto-distinto-0123456789abcdef"));

    await expect(authenticate(req, res, next)).rejects.toThrow("Token inválido o expirado");
  });

  it("token mal formado rechaza con 'Token inválido o expirado'", async () => {
    const { req, res, next } = conToken("no-es-un-jwt");

    await expect(authenticate(req, res, next)).rejects.toBeInstanceOf(NoAutenticadoError);
  });

  it("usuario que ya no existe en la base rechaza", async () => {
    findUnique.mockResolvedValue(null);
    const { req, res, next } = conToken(firmar());

    await expect(authenticate(req, res, next)).rejects.toThrow("El usuario del token ya no existe");
    expect(next).not.toHaveBeenCalled();
  });

  it("usuario inactivo rechaza con 'El usuario está inactivo'", async () => {
    findUnique.mockResolvedValue(usuarioDeBase({ activo: false }));
    const { req, res, next } = conToken(firmar());

    await expect(authenticate(req, res, next)).rejects.toThrow("El usuario está inactivo");
  });

  it("personal dado de baja rechaza aunque el usuario esté activo", async () => {
    findUnique.mockResolvedValue(
      usuarioDeBase({
        personal: { email: "x@ees7.edu.ar", nombre: "Laura", apellido: "Fernández", activo: false },
      }),
    );
    const { req, res, next } = conToken(firmar());

    await expect(authenticate(req, res, next)).rejects.toThrow("El usuario está inactivo");
  });

  it("con varios roles los permisos son la unión sin duplicados", async () => {
    findUnique.mockResolvedValue(
      usuarioDeBase({
        roles: [
          { nombre: "Docente", permisos: [{ codigo: "p37" }, { codigo: "p1" }] },
          { nombre: "Preceptor", permisos: [{ codigo: "p1" }, { codigo: "p41" }] },
        ],
      }),
    );
    const { req, res, next } = conToken(firmar());

    await authenticate(req, res, next);

    expect(req.usuario?.roles).toEqual(["Docente", "Preceptor"]);
    expect(req.usuario?.permisos).toEqual(["p37", "p1", "p41"]);
  });

  it("busca al usuario por el id del token y nunca carga el hash de la contraseña", async () => {
    findUnique.mockResolvedValue(usuarioDeBase());
    const { req, res, next } = conToken(firmar());

    await authenticate(req, res, next);

    expect(findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 7 }, omit: { contrasenia: true, contraseniaCambiadaEn: false } }),
    );
  });
});
