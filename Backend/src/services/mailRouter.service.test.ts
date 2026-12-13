import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrevoAdapter } from "../providers/mail/brevo.adapter";
import { ResendAdapter } from "../providers/mail/resend.adapter";
import { cuotaEnMemoria, fetchFalso, MENSAJE, respuesta } from "../test/mail";
import { crearMailRouter } from "./mailRouter.service";

const AHORA = new Date("2026-03-10T15:00:00Z");
const MEDIANOCHE = new Date("2026-03-11T00:00:00Z");
const config = { apiKey: "clave", from: { email: "no-responder@ejemplo.com", name: "EES" }, timeoutMs: 1000 };

let fetchMock: ReturnType<typeof fetchFalso>;

beforeEach(() => {
  vi.useFakeTimers({ now: AHORA, toFake: ["Date"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetchMock = fetchFalso();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function armar(consumo: Record<string, number> = {}) {
  const memoria = cuotaEnMemoria(consumo);
  const router = crearMailRouter({
    providers: [new BrevoAdapter({ ...config, dailyLimit: 285 }), new ResendAdapter({ ...config, dailyLimit: 95 })],
    cuota: memoria.cuota,
    degradadoMs: 15 * 60_000,
    esperaPorDefectoMs: 15 * 60_000,
  });
  return { router, ...memoria };
}

const urls = () => fetchMock.mock.calls.map(([url]) => new URL(String(url)).host);
const okBrevo = () => respuesta(201, { messageId: "<b1>" });
const okResend = () => respuesta(200, { id: "r1" });

describe("MailRouter", () => {
  it("envía por el primer proveedor y cuenta el cupo", async () => {
    fetchMock.mockResolvedValueOnce(okBrevo());
    const { router, consumo } = armar();

    expect(await router.despachar(MENSAJE)).toEqual({
      tipo: "enviado",
      provider: "brevo",
      externalMessageId: "<b1>",
    });
    expect(consumo).toEqual({ brevo: 1 });
  });

  it("rota sin llamar al proveedor que ya alcanzó su tope diario", async () => {
    fetchMock.mockResolvedValueOnce(okResend());
    const { router, consumo } = armar({ brevo: 285 });

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "enviado", provider: "resend" });
    expect(urls()).toEqual(["api.resend.com"]);
    expect(consumo).toEqual({ brevo: 285, resend: 1 });
  });

  it("ante un 429 marca agotado según Retry-After, devuelve el cupo y sigue con el siguiente", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(429, {}, { "retry-after": "120" })).mockResolvedValueOnce(okResend());
    const { router, consumo, agotados } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "enviado", provider: "resend" });
    expect(agotados.get("brevo")).toEqual(new Date(AHORA.getTime() + 120_000));
    expect(consumo).toEqual({ brevo: 0, resend: 1 });
  });

  it("ante un 5xx rota y conserva el cupo, sin marcar agotado", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(503)).mockResolvedValueOnce(okResend());
    const { router, consumo, agotados } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "enviado", provider: "resend" });
    expect(consumo).toEqual({ brevo: 1, resend: 1 });
    expect(agotados.size).toBe(0);
  });

  it("ante un timeout rota al siguiente", async () => {
    fetchMock.mockRejectedValueOnce(new DOMException("timeout", "TimeoutError")).mockResolvedValueOnce(okResend());
    const { router } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "enviado", provider: "resend" });
  });

  it("ante credenciales inválidas degrada el proveedor y rota", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(401)).mockResolvedValueOnce(okResend());
    const { router, degradados } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "enviado", provider: "resend" });
    expect(degradados.get("brevo")).toEqual(new Date(AHORA.getTime() + 15 * 60_000));
  });

  it("ante un rechazo permanente no rota", async () => {
    fetchMock.mockResolvedValueOnce(respuesta(400, { code: "invalid_parameter", message: "email inválido" }));
    const { router, consumo } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "rechazado", provider: "brevo" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(consumo).toEqual({ brevo: 0 });
  });

  it("si todos fallan por algo pasajero, el envío queda fallido", async () => {
    fetchMock.mockImplementation(async () => respuesta(500));
    const { router } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "fallido" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("con todos en su tope pide reprogramar a la medianoche UTC sin llamar a nadie", async () => {
    const { router } = armar({ brevo: 285, resend: 95 });

    expect(await router.despachar(MENSAJE)).toMatchObject({ tipo: "sinProveedor", reintentarEn: MEDIANOCHE });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("con todos en 429 reprograma al bloqueo que vence primero", async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(429, { code: "too_many_requests" }, { "x-sib-ratelimit-reset": "600" }))
      .mockResolvedValueOnce(respuesta(429, { name: "daily_quota_exceeded" }));
    const { router, agotados } = armar();

    expect(await router.despachar(MENSAJE)).toMatchObject({
      tipo: "sinProveedor",
      reintentarEn: new Date(AHORA.getTime() + 600_000),
    });
    expect(agotados.get("resend")).toEqual(MEDIANOCHE);
  });
});
