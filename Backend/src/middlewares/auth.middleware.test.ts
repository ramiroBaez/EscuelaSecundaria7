import { describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { authorize } from "./auth.middleware";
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
