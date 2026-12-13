import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { firmarSvix } from "../utils/firmaWebhook";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const createMany = vi.mocked(prisma.mailSuppression.createMany);

beforeEach(() => createMany.mockClear());

const ahora = () => String(Math.floor(Date.now() / 1000));

function enviarResend(evento: object, { timestamp = ahora(), firmado = evento } = {}) {
  // Con espacios: si la app re-serializara el JSON, la firma dejaría de coincidir.
  const cuerpo = JSON.stringify(evento, null, 2);
  const firma = firmarSvix(
    "msg_1",
    timestamp,
    Buffer.from(JSON.stringify(firmado, null, 2)),
    env.MAIL_RESEND_WEBHOOK_SECRET,
  );
  return request(app)
    .post("/webhooks/mail/resend")
    .set({
      "content-type": "application/json",
      "svix-id": "msg_1",
      "svix-timestamp": timestamp,
      "svix-signature": `v1,otrafirma v1,${firma}`,
    })
    .send(cuerpo);
}

const rebote = { type: "email.bounced", data: { to: ["Rebota@Ejemplo.com"], bounce: { type: "Permanent" } } };

const suprimidos = () =>
  createMany.mock.calls.map(([args]) => {
    const [fila] = [args?.data].flat() as { email: string; reason: string; sourceProvider: string }[];
    return [fila.email, fila.reason, fila.sourceProvider];
  });

describe("POST /webhooks/mail/resend", () => {
  it("suprime un rebote con firma válida, sin JWT", async () => {
    const res = await enviarResend(rebote);

    expect(res.status).toBe(200);
    expect(suprimidos()).toEqual([["rebota@ejemplo.com", "HARD_BOUNCE", "resend"]]);
  });

  it("registra una queja de spam", async () => {
    await enviarResend({ type: "email.complained", data: { to: ["queja@ejemplo.com"] } });

    expect(suprimidos()).toEqual([["queja@ejemplo.com", "SPAM_COMPLAINT", "resend"]]);
  });

  it("repetido es idempotente", async () => {
    await enviarResend(rebote);
    const res = await enviarResend(rebote);

    expect(res.status).toBe(200);
    expect(createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
  });

  it("rechaza un cuerpo alterado", async () => {
    const res = await enviarResend(rebote, { firmado: { ...rebote, type: "email.complained" } });

    expect(res.status).toBe(401);
    expect(createMany).not.toHaveBeenCalled();
  });

  it("rechaza un envío viejo aunque la firma sea correcta", async () => {
    const res = await enviarResend(rebote, { timestamp: String(Number(ahora()) - 3600) });

    expect(res.status).toBe(401);
  });

  it("acepta sin suprimir un rebote pasajero u otro evento", async () => {
    const pasajero = { ...rebote, data: { ...rebote.data, bounce: { type: "Transient" } } };

    expect((await enviarResend(pasajero)).status).toBe(200);
    expect((await enviarResend({ type: "email.delivered", data: {} })).status).toBe(200);
    expect(createMany).not.toHaveBeenCalled();
  });
});

describe("POST /webhooks/mail/brevo", () => {
  const evento = { event: "hard_bounce", email: "rebota@ejemplo.com" };
  const ruta = () => request(app).post("/webhooks/mail/brevo");
  const conToken = () => ruta().set("authorization", `Bearer ${env.MAIL_BREVO_WEBHOOK_TOKEN}`);

  it("acepta el token en el header", async () => {
    expect((await conToken().send(evento)).status).toBe(200);
    expect(suprimidos()).toEqual([["rebota@ejemplo.com", "HARD_BOUNCE", "brevo"]]);
  });

  it("acepta el token en la query", async () => {
    const res = await ruta().query({ token: env.MAIL_BREVO_WEBHOOK_TOKEN }).send({ ...evento, event: "spam" });

    expect(res.status).toBe(200);
    expect(suprimidos()).toEqual([["rebota@ejemplo.com", "SPAM_COMPLAINT", "brevo"]]);
  });

  it("sin token o con uno incorrecto responde 401", async () => {
    expect((await ruta().send(evento)).status).toBe(401);
    expect((await ruta().set("authorization", "Bearer otro").send(evento)).status).toBe(401);
    expect(createMany).not.toHaveBeenCalled();
  });

  it("ignora los demás eventos", async () => {
    expect((await conToken().send({ event: "delivered", email: "a@b.com" })).status).toBe(200);
    expect(createMany).not.toHaveBeenCalled();
  });
});

describe("el resto de la app", () => {
  it("sigue parseando JSON", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "no-es-un-email" });

    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Datos inválidos");
  });
});
