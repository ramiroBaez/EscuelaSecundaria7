import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError, NoAutenticadoError, SolicitudInvalidaError } from "../errors/app.error";
import { procesarEventoBrevo, procesarEventoResend } from "../services/mailWebhook.service";
import { firmaSvixValida, tokenValido } from "../utils/firmaWebhook";

const sinConfigurar = () => new AppError(503, "El webhook no está configurado");

/** Recibe el cuerpo crudo (`express.raw`): la firma se calcula sobre los bytes originales. */
export async function recibirResend(req: Request, res: Response) {
  if (!env.MAIL_RESEND_WEBHOOK_SECRET) throw sinConfigurar();

  const encabezados = {
    id: req.get("svix-id"),
    timestamp: req.get("svix-timestamp"),
    signature: req.get("svix-signature"),
  };
  if (!Buffer.isBuffer(req.body) || !firmaSvixValida(encabezados, req.body, env.MAIL_RESEND_WEBHOOK_SECRET)) {
    throw new NoAutenticadoError("Firma del webhook inválida");
  }

  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(req.body.toString("utf8"));
  } catch {
    throw new SolicitudInvalidaError("El cuerpo de la petición no es un JSON válido");
  }

  await procesarEventoResend(cuerpo);
  res.status(200).json({ recibido: true });
}

/** Se ejecuta antes de leer el cuerpo: sin token no se parsea nada. */
export function autorizarBrevo(req: Request, _res: Response, next: NextFunction) {
  if (!env.MAIL_BREVO_WEBHOOK_TOKEN) return next(sinConfigurar());

  const delHeader = req.get("authorization")?.replace(/^Bearer\s+/i, "");
  const delQuery = typeof req.query.token === "string" ? req.query.token : undefined;
  if (!tokenValido(delHeader ?? delQuery, env.MAIL_BREVO_WEBHOOK_TOKEN)) {
    return next(new NoAutenticadoError("Token del webhook inválido"));
  }
  return next();
}

export async function recibirBrevo(req: Request, res: Response) {
  await procesarEventoBrevo(req.body);
  res.status(200).json({ recibido: true });
}
