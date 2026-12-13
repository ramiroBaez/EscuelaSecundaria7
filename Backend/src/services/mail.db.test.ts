// ⚠️ Este archivo pega contra la DB real (PostgreSQL). No correr con `npm test`; usar `npm run test:db`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../config/prisma";
import { mailService } from "./mail.service";
import * as cola from "./mailQueue.service";
import { cuotaEnBaseDeDatos as cuota } from "./mailQuota.service";
import { estaSuprimido, suprimir } from "./mailSuppression.service";

const PREFIJO = "__test_db_mail_";
const PROVEEDOR = `${PREFIJO}proveedor`;

const correo = (nombre: string) => ({
  to: `${PREFIJO}${nombre}@ejemplo.com`,
  subject: "Prueba",
  text: "Hola",
});

/** Encola con una fecha muy vieja, para que sea lo primero que se reclame. */
async function encolarPrimero(nombre: string) {
  const { id } = await mailService.enqueue(correo(nombre));
  await prisma.mailJob.update({ where: { id }, data: { nextAttemptAt: new Date("2000-01-01T00:00:00Z") } });
  return id;
}

async function limpiar() {
  await prisma.mailJob.deleteMany({ where: { to: { startsWith: PREFIJO } } });
  await prisma.mailSuppression.deleteMany({ where: { email: { startsWith: PREFIJO } } });
  await prisma.mailProviderUsage.deleteMany({ where: { provider: PROVEEDOR } });
}

describe("Correo contra PostgreSQL", () => {
  beforeAll(limpiar);
  afterAll(async () => {
    await limpiar();
    await prisma.$disconnect();
  });

  it("reserva como mucho el límite aunque se pida en paralelo", async () => {
    const ahora = new Date();

    const reservas = await Promise.all(Array.from({ length: 20 }, () => cuota.reservar(PROVEEDOR, 5, ahora)));

    expect(reservas.filter(Boolean)).toHaveLength(5);
    expect((await cuota.estado(PROVEEDOR, ahora)).sentCount).toBe(5);
  });

  it("guarda los bloqueos sin corrimiento horario y los ve al día siguiente", async () => {
    const ahora = new Date();
    const hasta = new Date(ahora.getTime() + 48 * 3_600_000);

    await cuota.marcarAgotado(PROVEEDOR, hasta, ahora);

    const manana = new Date(ahora.getTime() + 24 * 3_600_000);
    expect((await cuota.estado(PROVEEDOR, manana)).exhaustedUntil).toEqual(hasta);
  });

  it("dos workers en paralelo no reclaman el mismo job", async () => {
    const ids = [await encolarPrimero("a"), await encolarPrimero("b")];

    const [uno, dos] = await Promise.all([cola.reclamarLote("w1", 1), cola.reclamarLote("w2", 1)]);

    const reclamados = [...uno, ...dos].map((job) => job.id);
    expect(reclamados.sort()).toEqual(ids.sort());
    expect(uno[0]).toMatchObject({ status: "PROCESSING", attempts: 1, lockedBy: "w1" });
    expect(Math.abs(uno[0].lockedAt!.getTime() - Date.now())).toBeLessThan(60_000);
    await prisma.mailJob.deleteMany({ where: { id: { in: ids } } });
  });

  it("recupera un job colgado y solo lo cierra su dueño", async () => {
    const id = await encolarPrimero("colgado");
    await cola.reclamarLote("caido", 1);

    await cola.cerrarJob(id, "otro", { status: "SENT" });
    await cola.recuperarColgados(5);
    expect(await prisma.mailJob.findUnique({ where: { id } })).toMatchObject({ status: "PROCESSING" });

    await prisma.mailJob.update({ where: { id }, data: { lockedAt: new Date(Date.now() - 6 * 60_000) } });
    await cola.recuperarColgados(5);
    expect(await prisma.mailJob.findUnique({ where: { id } })).toMatchObject({
      status: "PENDING",
      lockedBy: null,
    });
  });

  it("no duplica por clave de idempotencia, ni dentro de una transacción", async () => {
    const pedido = { ...correo("idem"), idempotencyKey: `${PREFIJO}clave` };
    const primero = await mailService.enqueue(pedido);

    const segundo = await prisma.$transaction((tx) => mailService.enqueue(pedido, tx));

    expect(segundo.id).toBe(primero.id);
  });

  it("si la transacción falla, el correo no queda encolado", async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await mailService.enqueue(correo("rollback"), tx);
        throw new Error("deshacer");
      }),
    ).rejects.toThrow("deshacer");

    expect(await prisma.mailJob.count({ where: { to: correo("rollback").to } })).toBe(0);
  });

  it("suprimir dos veces conserva el primer motivo", async () => {
    const email = correo("suprimido").to;

    await suprimir({ email, reason: "HARD_BOUNCE" });
    await suprimir({ email: email.toUpperCase(), reason: "MANUAL" });

    expect(await estaSuprimido(email)).toBe(true);
    expect(await prisma.mailSuppression.findUnique({ where: { email } })).toMatchObject({
      reason: "HARD_BOUNCE",
    });
    expect((await mailService.enqueue(correo("suprimido"))).status).toBe("SUPPRESSED");
  });
});
