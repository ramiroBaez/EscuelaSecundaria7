import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { SolicitudInvalidaError } from "../errors/app.error";
import { correoDeRecuperacion } from "../templates/mail/recuperacion";
import { PRIORIDAD } from "../types/mail.types";
import { mailService } from "./mail.service";

/** Tope de correos por cuenta: protege la casilla y el cupo diario de envíos. */
const MAXIMO_POR_HORA = 3;
const ENLACE_INVALIDO = "El enlace no es válido o venció. Pedí uno nuevo.";

export const hashDeToken = (token: string) => createHash("sha256").update(token).digest("hex");

function enlaceDeRestablecimiento(token: string): string {
  const base = env.FRONTEND_URL.split(",")[0].trim().replace(/\/+$/, "");
  // En el fragmento (#) el token no viaja al servidor ni queda en sus logs.
  return `${base}/restablecer-contrasenia#token=${token}`;
}

/**
 * Encola el correo con el enlace si la cuenta existe y está habilitada. No informa nada al
 * llamador: la respuesta del endpoint tiene que ser la misma en todos los casos.
 */
export async function solicitarRecuperacion(email: string): Promise<void> {
  const usuario = await prisma.usuario.findFirst({
    where: { personal: { email } },
    include: { personal: true },
  });
  if (!usuario?.activo || !usuario.personal.activo) return;

  const ahora = new Date();
  const recientes = await prisma.passwordResetToken.count({
    where: { usuarioId: usuario.id, createdAt: { gt: new Date(ahora.getTime() - 3_600_000) } },
  });
  if (recientes >= MAXIMO_POR_HORA) return;

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(ahora.getTime() + env.PASSWORD_RESET_TTL_MINUTES * 60_000);
  const correo = correoDeRecuperacion({
    nombre: usuario.personal.nombre,
    enlace: enlaceDeRestablecimiento(token),
    minutos: env.PASSWORD_RESET_TTL_MINUTES,
  });

  await prisma.$transaction(async (tx) => {
    // Solo sirve el último enlace pedido.
    await tx.passwordResetToken.updateMany({
      where: { usuarioId: usuario.id, usedAt: null },
      data: { usedAt: ahora },
    });
    await tx.passwordResetToken.create({
      data: { usuarioId: usuario.id, tokenHash: hashDeToken(token), expiresAt },
    });
    await mailService.enqueue(
      { to: usuario.personal.email, ...correo, priority: PRIORIDAD.alta, expiresAt, sensitive: true },
      tx,
    );
  });
}

/** Cambia la contraseña con un token válido y cierra las sesiones abiertas. */
export async function restablecerContrasenia(token: string, contraseniaNueva: string): Promise<void> {
  const ahora = new Date();
  const registro = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashDeToken(token) },
    include: { usuario: { include: { personal: true } } },
  });

  if (
    !registro ||
    registro.usedAt ||
    registro.expiresAt <= ahora ||
    !registro.usuario.activo ||
    !registro.usuario.personal.activo
  ) {
    throw new SolicitudInvalidaError(ENLACE_INVALIDO);
  }

  const contrasenia = await bcrypt.hash(contraseniaNueva, env.BCRYPT_ROUNDS);

  await prisma.$transaction(async (tx) => {
    // Se toma el token de forma atómica: dos pedidos simultáneos no lo usan dos veces.
    const { count } = await tx.passwordResetToken.updateMany({
      where: { id: registro.id, usedAt: null, expiresAt: { gt: ahora } },
      data: { usedAt: ahora },
    });
    if (count !== 1) throw new SolicitudInvalidaError(ENLACE_INVALIDO);

    await tx.usuario.update({
      where: { id: registro.usuarioId },
      data: { contrasenia, contraseniaCambiadaEn: ahora },
    });
    await tx.passwordResetToken.updateMany({
      where: { usuarioId: registro.usuarioId, usedAt: null },
      data: { usedAt: ahora },
    });
  });
}
