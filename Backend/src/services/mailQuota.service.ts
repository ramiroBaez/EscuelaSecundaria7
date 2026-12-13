import { prisma } from "../config/prisma";
import { diaUtc } from "../utils/mailFechas";

/** Bloqueos vigentes y consumo del día de un proveedor. */
export interface EstadoProveedor {
  sentCount: number;
  exhaustedUntil: Date | null;
  degradedUntil: Date | null;
}

export interface RepositorioDeCuota {
  estado(provider: string, ahora: Date): Promise<EstadoProveedor>;
  /** Toma un cupo del día. Devuelve el día reservado, o `null` si ya no quedan. */
  reservar(provider: string, limite: number, ahora: Date): Promise<string | null>;
  devolver(provider: string, dia: string): Promise<void>;
  marcarAgotado(provider: string, hasta: Date, ahora: Date): Promise<void>;
  marcarDegradado(provider: string, hasta: Date, ahora: Date): Promise<void>;
}

function mayor(fechas: (Date | null)[]): Date | null {
  return fechas.reduce<Date | null>((max, f) => (f && (!max || f > max) ? f : max), null);
}

async function marcar(
  provider: string,
  ahora: Date,
  bloqueo: { exhaustedUntil: Date } | { degradedUntil: Date },
): Promise<void> {
  const usageDateUtc = diaUtc(ahora);
  await prisma.mailProviderUsage.upsert({
    where: { provider_usageDateUtc: { provider, usageDateUtc } },
    create: { provider, usageDateUtc, ...bloqueo },
    update: bloqueo,
  });
}

export const cuotaEnBaseDeDatos: RepositorioDeCuota = {
  async estado(provider, ahora) {
    const usageDateUtc = diaUtc(ahora);
    // Un bloqueo puede haberse marcado ayer y seguir vigente hoy.
    const filas = await prisma.mailProviderUsage.findMany({
      where: {
        provider,
        OR: [{ usageDateUtc }, { exhaustedUntil: { gt: ahora } }, { degradedUntil: { gt: ahora } }],
      },
    });
    const vigente = (f: Date | null) => (f && f > ahora ? f : null);

    return {
      sentCount: filas.find((f) => f.usageDateUtc === usageDateUtc)?.sentCount ?? 0,
      exhaustedUntil: mayor(filas.map((f) => vigente(f.exhaustedUntil))),
      degradedUntil: mayor(filas.map((f) => vigente(f.degradedUntil))),
    };
  },

  async reservar(provider, limite, ahora) {
    const dia = diaUtc(ahora);
    // Una sola sentencia: dos workers no pueden pasarse del límite.
    const filas = await prisma.$queryRaw<{ sentCount: number }[]>`
      INSERT INTO "MailProviderUsage" ("provider", "usageDateUtc", "sentCount")
      VALUES (${provider}, ${dia}, 1)
      ON CONFLICT ("provider", "usageDateUtc")
      DO UPDATE SET "sentCount" = "MailProviderUsage"."sentCount" + 1
      WHERE "MailProviderUsage"."sentCount" < ${limite}
      RETURNING "sentCount"`;
    return filas.length > 0 ? dia : null;
  },

  async devolver(provider, dia) {
    await prisma.mailProviderUsage.updateMany({
      where: { provider, usageDateUtc: dia, sentCount: { gt: 0 } },
      data: { sentCount: { decrement: 1 } },
    });
  },

  async marcarAgotado(provider, hasta, ahora) {
    await marcar(provider, ahora, { exhaustedUntil: hasta });
  },

  async marcarDegradado(provider, hasta, ahora) {
    await marcar(provider, ahora, { degradedUntil: hasta });
  },
};
