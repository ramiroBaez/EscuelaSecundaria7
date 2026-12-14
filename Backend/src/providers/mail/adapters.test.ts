import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PermanentDeliveryError,
  ProviderAuthError,
  QuotaExceededError,
  TransientProviderError,
} from "../../errors/mail.error";
import { fetchFalso, MENSAJE, respuesta } from "../../test/mail";
import { BrevoAdapter } from "./brevo.adapter";
import { MailpitAdapter } from "./mailpit.adapter";
import { ResendAdapter } from "./resend.adapter";

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: vi.fn(() => ({ sendMail })) } }));

const from = { email: "no-responder@ejemplo.com", name: "EES" };
const config = { apiKey: "clave", dailyLimit: 10, from, timeoutMs: 1000 };
const brevo = new BrevoAdapter(config);
const resend = new ResendAdapter(config);

let fetchMock: ReturnType<typeof fetchFalso>;

beforeEach(() => {
  fetchMock = fetchFalso();
  sendMail.mockReset();
});

afterEach(() => vi.unstubAllGlobals());

describe("BrevoAdapter y ResendAdapter", () => {
  it("arma el pedido de Brevo con su clave y la clave de idempotencia", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(201, { messageId: "<b1>" }));

    await brevo.send(MENSAJE);

    const [url, pedido] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(pedido?.headers).toMatchObject({ "api-key": "clave" });
    expect(pedido?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(String(pedido?.body))).toMatchObject({
      sender: from,
      to: [{ email: MENSAJE.to }],
      htmlContent: MENSAJE.html,
      headers: { idempotencyKey: MENSAJE.idempotencyKey },
    });
  });

  it("arma el pedido de Resend con Bearer e Idempotency-Key", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, { id: "r1" }));

    expect(await resend.send(MENSAJE)).toEqual({ externalMessageId: "r1" });

    const [url, pedido] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(pedido?.headers).toMatchObject({
      authorization: "Bearer clave",
      "idempotency-key": MENSAJE.idempotencyKey,
    });
    expect(JSON.parse(String(pedido?.body))).toMatchObject({ from: "EES <no-responder@ejemplo.com>" });
  });

  it.each([
    [429, {}, QuotaExceededError],
    [402, { code: "not_enough_credits" }, QuotaExceededError],
    [400, { code: "not_enough_credits" }, QuotaExceededError],
    [401, {}, ProviderAuthError],
    [403, {}, ProviderAuthError],
    [500, {}, TransientProviderError],
    [409, {}, TransientProviderError],
    [400, { code: "duplicate_parameter" }, TransientProviderError],
    [400, { code: "invalid_parameter" }, PermanentDeliveryError],
    [422, {}, PermanentDeliveryError],
  ])("Brevo: HTTP %i %o → %o", async (status, body, clase) => {
    fetchMock.mockResolvedValueOnce(respuesta(status, body));

    await expect(brevo.send(MENSAJE)).rejects.toBeInstanceOf(clase);
  });

  it("un error de red sale como TransientProviderError", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    await expect(resend.send(MENSAJE)).rejects.toBeInstanceOf(TransientProviderError);
  });

  it("toma Retry-After como fecha del reintento", async () => {
    const fecha = "Wed, 11 Mar 2026 08:00:00 GMT";
    fetchMock.mockResolvedValueOnce(respuesta(429, {}, { "retry-after": fecha }));

    await expect(resend.send(MENSAJE)).rejects.toMatchObject({ retryAfter: new Date(fecha) });
  });
});

describe("MailpitAdapter", () => {
  const mailpit = new MailpitAdapter({ host: "localhost", port: 1025, dailyLimit: 10, from, timeoutMs: 1000 });

  it("envía por SMTP", async () => {
    sendMail.mockResolvedValueOnce({ messageId: "<m1>" });

    expect(await mailpit.send(MENSAJE)).toEqual({ externalMessageId: "<m1>" });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: MENSAJE.to, subject: MENSAJE.subject }));
  });

  it.each([
    [{ responseCode: 550 }, PermanentDeliveryError],
    [{ responseCode: 451 }, TransientProviderError],
    [{ code: "ECONNECTION" }, TransientProviderError],
    [{ code: "EAUTH", responseCode: 535 }, ProviderAuthError],
  ])("traduce el error SMTP %o", async (datos, clase) => {
    sendMail.mockRejectedValueOnce(Object.assign(new Error("smtp"), datos));

    await expect(mailpit.send(MENSAJE)).rejects.toBeInstanceOf(clase);
  });
});

describe("adjuntos", () => {
  const content = Buffer.from("%PDF-prueba");
  const conAdjunto = {
    ...MENSAJE,
    attachments: [{ filename: "boletin.pdf", contentType: "application/pdf", content }],
  };
  const cuerpoEnviado = () => JSON.parse(String(fetchMock.mock.calls[0][1]?.body));

  it("Brevo usa `attachment` con name y content en base64", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(201));

    await brevo.send(conAdjunto);

    expect(cuerpoEnviado().attachment).toEqual([{ name: "boletin.pdf", content: content.toString("base64") }]);
    expect(cuerpoEnviado().attachments).toBeUndefined();
  });

  it("Resend usa `attachments` con filename y content en base64", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200));

    await resend.send(conAdjunto);

    expect(cuerpoEnviado().attachments).toEqual([
      { filename: "boletin.pdf", content: content.toString("base64"), content_type: "application/pdf" },
    ]);
  });

  it("Mailpit pasa el Buffer a nodemailer", async () => {
    sendMail.mockResolvedValueOnce({ messageId: "<m1>" });
    const mailpit = new MailpitAdapter({ host: "localhost", port: 1025, dailyLimit: 10, from, timeoutMs: 1000 });

    await mailpit.send(conAdjunto);

    expect(sendMail.mock.calls[0][0].attachments).toEqual([
      { filename: "boletin.pdf", contentType: "application/pdf", content },
    ]);
  });
});
