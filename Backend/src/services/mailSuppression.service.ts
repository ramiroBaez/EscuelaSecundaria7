import { prisma } from "../config/prisma";
import type { MailSuppressionReason, Prisma } from "../generated/prisma/client";

type ClienteSupresion = Pick<typeof prisma, "mailSuppression">;

export interface DatosSupresion {
  email: string;
  reason: MailSuppressionReason;
  sourceProvider?: string;
  rawEvent?: Prisma.InputJsonValue;
}

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function estaSuprimido(email: string, db: ClienteSupresion = prisma): Promise<boolean> {
  const fila = await db.mailSuppression.findUnique({
    where: { email: normalizarEmail(email) },
    select: { id: true },
  });
  return fila !== null;
}

/**
 * Agrega una dirección a la lista de supresión. Es idempotente (`ON CONFLICT DO NOTHING`):
 * un webhook repetido no falla y se conserva el primer motivo registrado.
 */
export async function suprimir(datos: DatosSupresion, db: ClienteSupresion = prisma): Promise<void> {
  await db.mailSuppression.createMany({
    data: [{ ...datos, email: normalizarEmail(datos.email) }],
    skipDuplicates: true,
  });
}
