import { describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { Prisma } from "../generated/prisma/client";
import { errorHandler } from "./error.middleware";
import {
  AppError,
  ConflictoError,
  NoAutenticadoError,
  NoAutorizadoError,
  NoEncontradoError,
  SolicitudInvalidaError,
} from "../errors/app.error";

function crearMocks() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const req = {} as Request;
  const res = { status } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;
  return { req, res, next, status, json };
}

describe("errorHandler", () => {
  it("responde con el estado y mensaje de un AppError sin detalles", () => {
    const { req, res, next, status, json } = crearMocks();

    errorHandler(new AppError(418, "Error personalizado"), req, res, next);

    expect(status).toHaveBeenCalledWith(418);
    expect(json).toHaveBeenCalledWith({ mensaje: "Error personalizado" });
    expect("detalles" in json.mock.calls[0][0]).toBe(false);
  });

  it("incluye la clave detalles cuando AppError los provee", () => {
    const { req, res, next, status, json } = crearMocks();
    const detalles = { campo: "email", motivo: "duplicado" };

    errorHandler(new AppError(400, "Con detalles", detalles), req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      mensaje: "Con detalles",
      detalles,
    });
  });

  it.each([
    {
      nombre: "SolicitudInvalidaError",
      error: new SolicitudInvalidaError(),
      estado: 400,
      mensaje: "Datos inválidos",
    },
    {
      nombre: "NoAutenticadoError",
      error: new NoAutenticadoError(),
      estado: 401,
      mensaje: "No autenticado",
    },
    {
      nombre: "NoAutorizadoError",
      error: new NoAutorizadoError(),
      estado: 403,
      mensaje: "No tenés permiso para realizar esta acción",
    },
    {
      nombre: "NoEncontradoError",
      error: new NoEncontradoError(),
      estado: 404,
      mensaje: "No encontrado",
    },
    {
      nombre: "ConflictoError",
      error: new ConflictoError(),
      estado: 409,
      mensaje: "Conflicto con el estado actual del recurso",
    },
  ])("$nombre responde $estado con su mensaje por defecto", ({ error, estado, mensaje }) => {
    const { req, res, next, status, json } = crearMocks();

    errorHandler(error, req, res, next);

    expect(status).toHaveBeenCalledWith(estado);
    expect(json).toHaveBeenCalledWith({ mensaje });
  });

  it("traduce ZodError a 400 con campo unido por punto y mensaje por issue", () => {
    const { req, res, next, status, json } = crearMocks();
    const esquema = z.object({
      contactosEmergencia: z.array(
        z.object({
          email: z.email("Email inválido"),
        }),
      ),
    });
    const resultado = esquema.safeParse({
      contactosEmergencia: [{ email: "invalido" }],
    });
    expect(resultado.success).toBe(false);
    const zodError = (resultado as { success: false; error: ZodError }).error;

    errorHandler(zodError, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      mensaje: "Datos inválidos",
      detalles: [
        {
          campo: "contactosEmergencia.0.email",
          mensaje: "Email inválido",
        },
      ],
    });
  });

  it("traduce Prisma P2002 a 409", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = new Prisma.PrismaClientKnownRequestError("Unique constraint", {
      code: "P2002",
      clientVersion: "7.9.1",
    });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ mensaje: "Ya existe un registro con ese valor" });
  });

  it("traduce Prisma P2025 a 404", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = new Prisma.PrismaClientKnownRequestError("Not found", {
      code: "P2025",
      clientVersion: "7.9.1",
    });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({ mensaje: "No encontrado" });
  });

  it("traduce Prisma P2003 al borrar (hay filas que dependen de esta) a 409", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = new Prisma.PrismaClientKnownRequestError("FK constraint", {
      code: "P2003",
      clientVersion: "7.9.1",
      meta: {
        driverAdapterError: {
          cause: { originalMessage: 'update or delete on table "Aula" violates foreign key constraint' },
        },
      },
    });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ mensaje: "Hay registros relacionados" });
  });

  it("traduce Prisma P2003 al crear o editar con una referencia inexistente a 400", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = new Prisma.PrismaClientKnownRequestError("FK constraint", {
      code: "P2003",
      clientVersion: "7.9.1",
      meta: {
        driverAdapterError: {
          cause: { originalMessage: 'insert or update on table "Inscripcion" violates foreign key constraint' },
        },
      },
    });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ mensaje: "Referencia inexistente" });
  });

  it("traduce Prisma P2002 indicando los campos de la restricción única", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = new Prisma.PrismaClientKnownRequestError("Unique", {
      code: "P2002",
      clientVersion: "7.9.1",
      meta: { driverAdapterError: { cause: { constraint: { fields: ['"estudianteDni"', '"cursadaId"'] } } } },
    });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ mensaje: "Ya existe un registro con ese valor (estudianteDni, cursadaId)" });
  });

  it("responde 400 si el body no es un JSON válido", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = Object.assign(new SyntaxError("Unexpected token"), { type: "entity.parse.failed" });

    errorHandler(err, req, res, next);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ mensaje: "El cuerpo de la petición no es un JSON válido" });
  });

  it("cae al 500 para códigos de Prisma no mapeados", () => {
    const { req, res, next, status, json } = crearMocks();
    const err = new Prisma.PrismaClientKnownRequestError("Unknown", {
      code: "P2000",
      clientVersion: "7.9.1",
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      errorHandler(err, req, res, next);

      expect(status).toHaveBeenCalledWith(500);
      expect(json).toHaveBeenCalledWith({ mensaje: "Error interno del servidor" });
      expect(spy).toHaveBeenCalledWith(err);
    } finally {
      spy.mockRestore();
    }
  });

  it("responde 500 y loguea con console.error para Error genérico y valores no-Error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const m1 = crearMocks();
      const errGenerico = new Error("Fallo inesperado");
      errorHandler(errGenerico, m1.req, m1.res, m1.next);
      expect(m1.status).toHaveBeenCalledWith(500);
      expect(m1.json).toHaveBeenCalledWith({ mensaje: "Error interno del servidor" });
      expect(spy).toHaveBeenCalledWith(errGenerico);

      const m2 = crearMocks();
      errorHandler("cadena suelta", m2.req, m2.res, m2.next);
      expect(m2.status).toHaveBeenCalledWith(500);
      expect(m2.json).toHaveBeenCalledWith({ mensaje: "Error interno del servidor" });
      expect(spy).toHaveBeenCalledWith("cadena suelta");
    } finally {
      spy.mockRestore();
    }
  });
});
