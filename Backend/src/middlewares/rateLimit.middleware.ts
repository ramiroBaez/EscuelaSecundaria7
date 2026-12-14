import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/app.error";

/**
 * Límite de peticiones por IP con ventana deslizante, en memoria (cuenta por instancia).
 * Detrás de un proxy hay que configurar `trust proxy` para que `req.ip` sea el del cliente.
 */
export function limitarPeticiones({ maximo, ventanaMs }: { maximo: number; ventanaMs: number }) {
  const registros = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ahora = Date.now();
    const clave = req.ip ?? "desconocida";

    // Evita que el mapa crezca sin límite.
    if (registros.size > 1000) {
      for (const [ip, momentos] of registros) {
        if (momentos.every((t) => ahora - t >= ventanaMs)) registros.delete(ip);
      }
    }

    const vigentes = (registros.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
    if (vigentes.length >= maximo) {
      res.set("Retry-After", String(Math.ceil((vigentes[0] + ventanaMs - ahora) / 1000)));
      return next(new AppError(429, "Demasiados intentos. Esperá unos minutos y volvé a probar."));
    }

    registros.set(clave, [...vigentes, ahora]);
    return next();
  };
}
