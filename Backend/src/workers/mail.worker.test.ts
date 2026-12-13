import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MailJob } from "../generated/prisma/client";
import * as cola from "../services/mailQueue.service";
import type { ResultadoEnvio } from "../services/mailRouter.service";
import { estaSuprimido } from "../services/mailSuppression.service";
import { crearMailWorker } from "./mail.worker";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());
vi.mock("../services/mailQueue.service");
vi.mock("../services/mailSuppression.service");

const AHORA = new Date("2026-03-10T15:00:00Z");
const despachar = vi.fn();

const job = (datos: Partial<MailJob> = {}) =>
  ({
    id: 7,
    to: "destino@ejemplo.com",
    subject: "Asunto",
    html: "<p>Hola</p>",
    text: null,
    providerKey: "clave",
    attempts: 1,
    maxAttempts: 6,
    ...datos,
  }) as MailJob;

const worker = () =>
  crearMailWorker({
    router: { despachar },
    workerId: "w1",
    tamanioLote: 10,
    intervaloMs: 1000,
    minutosBloqueo: 5,
  });

async function procesar(resultado: ResultadoEnvio, datos: Partial<MailJob> = {}) {
  vi.mocked(cola.reclamarLote).mockResolvedValue([job(datos)]);
  despachar.mockResolvedValue(resultado);
  await worker().ejecutarUnaVez();
  return vi.mocked(cola.cerrarJob).mock.calls[0][2];
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: AHORA, toFake: ["Date"] });
  vi.mocked(cola.renovarBloqueo).mockResolvedValue(true);
  vi.mocked(estaSuprimido).mockResolvedValue(false);
});

afterEach(() => vi.useRealTimers());

describe("Worker de correo", () => {
  it("un destinatario suprimido no llega a ningún adaptador ni consume intento", async () => {
    vi.mocked(estaSuprimido).mockResolvedValue(true);
    vi.mocked(cola.reclamarLote).mockResolvedValue([job()]);

    await worker().ejecutarUnaVez();

    expect(despachar).not.toHaveBeenCalled();
    expect(cola.cerrarJob).toHaveBeenCalledWith(7, "w1", { status: "SUPPRESSED", attempts: { decrement: 1 } });
  });

  it("guarda la auditoría del envío", async () => {
    expect(await procesar({ tipo: "enviado", provider: "brevo", externalMessageId: "<b1>" })).toMatchObject({
      status: "SENT",
      providerUsed: "brevo",
      externalMessageId: "<b1>",
      sentAt: AHORA,
    });
  });

  it("un rechazo permanente falla en el primer intento", async () => {
    expect(await procesar({ tipo: "rechazado", provider: "brevo", error: "400" })).toMatchObject({
      status: "FAILED",
      lastError: "400",
    });
  });

  it("un fallo pasajero se reprograma con backoff", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    expect(await procesar({ tipo: "fallido", error: "503" }, { attempts: 3 })).toMatchObject({
      status: "PENDING",
      nextAttemptAt: new Date(AHORA.getTime() + 600_000),
    });
  });

  it("al agotar maxAttempts queda fallido", async () => {
    expect(await procesar({ tipo: "fallido", error: "503" }, { attempts: 6 })).toMatchObject({
      status: "FAILED",
    });
  });

  it("sin proveedores con cupo reprograma sin consumir el intento", async () => {
    const reintentarEn = new Date("2026-03-11T00:00:00Z");

    expect(await procesar({ tipo: "sinProveedor", reintentarEn, error: "cuota" }, { attempts: 6 })).toMatchObject({
      status: "PENDING",
      nextAttemptAt: reintentarEn,
      attempts: { decrement: 1 },
    });
  });

  it("no envía un job que ya tomó otro worker", async () => {
    vi.mocked(cola.renovarBloqueo).mockResolvedValue(false);
    vi.mocked(cola.reclamarLote).mockResolvedValue([job()]);

    await worker().ejecutarUnaVez();

    expect(despachar).not.toHaveBeenCalled();
  });

  it("al detenerse termina el envío en curso y devuelve el resto del lote", async () => {
    vi.mocked(cola.reclamarLote).mockResolvedValue([job({ id: 1 }), job({ id: 2 })]);
    const instancia = worker();
    despachar.mockImplementation(async () => {
      void instancia.detener();
      return { tipo: "enviado", provider: "brevo", externalMessageId: null };
    });

    await instancia.ejecutarUnaVez();

    expect(despachar).toHaveBeenCalledTimes(1);
    expect(cola.cerrarJob).toHaveBeenCalledWith(1, "w1", expect.objectContaining({ status: "SENT" }));
    expect(cola.soltarJob).toHaveBeenCalledWith(2, "w1");
  });
});
