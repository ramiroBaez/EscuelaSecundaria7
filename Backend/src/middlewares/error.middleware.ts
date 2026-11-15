import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client";
import { AppError } from "../errors/app.error";

type ErrorDeBody = Error & { type: string };

function esErrorDeBody(err: unknown): err is ErrorDeBody {
  return (
    err instanceof Error &&
    typeof (err as { type?: unknown }).type === "string" &&
    ["entity.parse.failed", "entity.too.large"].includes((err as ErrorDeBody).type)
  );
}

type MetaConAdaptador = {
  target?: unknown;
  driverAdapterError?: {
    cause?: { originalMessage?: string; constraint?: { fields?: string[] } };
  };
};

/** Campos de la restricción única violada, p. ej. "estudianteDni, cursadaId". */
function camposDeLaRestriccion(err: Prisma.PrismaClientKnownRequestError): string | null {
  const meta = err.meta as MetaConAdaptador | undefined;
  // Con el adaptador de pg, los campos vienen en `meta.driverAdapterError`, entre comillas.
  const campos = meta?.driverAdapterError?.cause?.constraint?.fields ?? meta?.target;
  if (Array.isArray(campos) && campos.length > 0) {
    return campos.map((campo) => String(campo).replaceAll('"', "")).join(", ");
  }
  return typeof campos === "string" ? campos : null;
}

/**
 * En un P2003, distingue un DELETE/UPDATE que deja filas huérfanas (hay registros
 * que dependen de este: 409) de un INSERT/UPDATE con una referencia que no existe (400).
 */
function esBorrado(err: Prisma.PrismaClientKnownRequestError): boolean {
  const mensaje = (err.meta as MetaConAdaptador | undefined)?.driverAdapterError?.cause?.originalMessage;
  return typeof mensaje === "string" && mensaje.startsWith("update or delete on table");
}

/**
 * Middleware global de manejo de errores.
 *
 * Traduce los errores de aplicación, de Zod y de Prisma a los códigos HTTP
 * correctos. Debe montarse en la app DESPUÉS de todas las rutas:
 * `app.use(errorHandler)`.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // --- Errores de aplicación (401, 403, 404, 409, 400 lanzados a mano) ---
  // Van primero porque son los más específicos: los lanzan los middlewares de
  // autenticación/autorización y los services.
  if (err instanceof AppError) {
    return res.status(err.estado).json({
      mensaje: err.message,
      ...(err.detalles !== undefined ? { detalles: err.detalles } : {}),
    });
  }

  // --- Errores de validación de Zod ---
  if (err instanceof ZodError) {
    return res.status(400).json({
      mensaje: "Datos inválidos",
      detalles: err.issues.map((i) => ({
        campo: i.path.join("."),
        mensaje: i.message,
      })),
    });
  }

  // --- Errores del parser de body (express.json) ---
  // JSON mal formado o body demasiado grande: es un error del cliente, no del servidor.
  if (esErrorDeBody(err)) {
    return res.status(err.type === "entity.too.large" ? 413 : 400).json({
      mensaje:
        err.type === "entity.too.large"
          ? "El cuerpo de la petición es demasiado grande"
          : "El cuerpo de la petición no es un JSON válido",
    });
  }

  // --- Errores conocidos de Prisma ---
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002": { // Violación de restricción @unique
        const campos = camposDeLaRestriccion(err);
        return res.status(409).json({
          mensaje: campos
            ? `Ya existe un registro con ese valor (${campos})`
            : "Ya existe un registro con ese valor",
        });
      }
      case "P2025": // Registro requerido no encontrado
        return res.status(404).json({ mensaje: "No encontrado" });
      case "P2003": // Clave foránea
        // Al BORRAR, hay filas que dependen de esta; al CREAR/EDITAR, la referencia no existe.
        return res.status(esBorrado(err) ? 409 : 400).json({
          mensaje: esBorrado(err) ? "Hay registros relacionados" : "Referencia inexistente",
        });
    }
  }

  // --- Prisma rechazó la consulta por tipos/valores que no corresponden ---
  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({ mensaje: "Datos inválidos" });
  }

  // --- Fallback: cualquier otro error ---
  console.error(err);
  return res.status(500).json({ mensaje: "Error interno del servidor" });
}
