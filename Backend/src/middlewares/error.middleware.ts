import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client";

/**
 * Middleware global de manejo de errores.
 *
 * Traduce los errores de Zod y de Prisma a los códigos HTTP correctos.
 * Debe montarse en la app DESPUÉS de todas las rutas: `app.use(errorHandler)`.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) {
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

  // --- Errores conocidos de Prisma ---
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002": // Violación de restricción @unique
        return res.status(409).json({ mensaje: "Ya existe un registro con ese valor" });
      case "P2025": // Registro requerido no encontrado
        return res.status(404).json({ mensaje: "No encontrado" });
      case "P2003": // Violación de clave foránea / registros relacionados
        return res.status(409).json({ mensaje: "Hay registros relacionados" });
    }
  }

  // --- Fallback: cualquier otro error ---
  console.error(err);
  return res.status(500).json({ mensaje: "Error interno del servidor" });
}
