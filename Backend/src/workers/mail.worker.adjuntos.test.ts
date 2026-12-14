import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../errors/app.error";
import { Prisma, type MailJob } from "../generated/prisma/client";
import * as cola from "../services/mailQueue.service";
import { estaSuprimido } from "../services/mailSuppression.service";
import { cifrar } from "../utils/cifrado";
import { crearMailWorker } from "./mail.worker";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());
vi.mock("../services/mailQueue.service");
vi.mock("../services/mailSuppression.service");

const CREADO = new Date("2026-03-10T15:00:00Z");
const despachar = vi.fn();
const generar = vi.fn();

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
    sensitive: false,
    attachments: null,
    expiresAt: null,
    createdAt: CREADO,
    ...datos,
  }) as MailJob;

async function procesar(datos: Partial<MailJob>) {
  vi.mocked(cola.reclamarLote).mockResolvedValue([job(datos)]);
  await crearMailWorker({
    router: { despachar },
    workerId: "w1",
    tamanioLote: 10,
    intervaloMs: 1000,
    minutosBloqueo: 5,
    generadores: { reporte: generar },
    maxBytesAdjuntos: 10,
  }).ejecutarUnaVez();
  return vi.mocked(cola.cerrarJob).mock.calls[0][2];
}

const referencia = {
  filename: "r.pdf",
  contentType: "application/pdf",
  referencia: { tipo: "reporte", datos: { dni: 1 } },
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: new Date("2026-03-10T16:00:00Z"), toFake: ["Date"] });
  vi.mocked(cola.renovarBloqueo).mockResolvedValue(true);
  vi.mocked(estaSuprimido).mockResolvedValue(false);
  despachar.mockResolvedValue({ tipo: "enviado", provider: "brevo", externalMessageId: null });
  generar.mockResolvedValue(Buffer.from("PDF"));
});

afterEach(() => vi.useRealTimers());

describe("Worker: vencimiento, cifrado y adjuntos", () => {
  it("genera el adjunto de una referencia con la fecha del pedido", async () => {
    await procesar({ attachments: [referencia] });

    expect(generar).toHaveBeenCalledWith({ dni: 1 }, CREADO);
    expect(despachar.mock.calls[0][0].attachments).toEqual([
      { filename: "r.pdf", contentType: "application/pdf", content: Buffer.from("PDF") },
    ]);
  });

  it("descifra el cuerpo sensible y lo borra al enviarlo", async () => {
    const datos = await procesar({ sensitive: true, html: cifrar("<p>token</p>") });

    expect(despachar.mock.calls[0][0].html).toBe("<p>token</p>");
    expect(datos).toMatchObject({ status: "SENT", html: null, text: null });
  });

  it("borra el contenido guardado de los adjuntos al terminar, no las referencias", async () => {
    const conContenido = { filename: "a.txt", contentType: "text/plain", contenido: "aG9sYQ==" };

    expect(await procesar({ attachments: [conContenido] })).toMatchObject({ attachments: Prisma.DbNull });
    vi.mocked(cola.cerrarJob).mockClear();
    expect(await procesar({ attachments: [referencia] })).not.toHaveProperty("attachments");
  });

  it("no envía un correo vencido", async () => {
    const datos = await procesar({ expiresAt: new Date("2026-03-10T15:30:00Z"), sensitive: true });

    expect(despachar).not.toHaveBeenCalled();
    expect(datos).toMatchObject({ status: "FAILED", html: null });
  });

  it.each([
    ["una regla de negocio", new AppError(409, "no corresponde"), "FAILED"],
    ["un error pasajero", new Error("sin base"), "PENDING"],
  ])("si generar el adjunto falla por %s queda %s", async (_caso, error, estado) => {
    generar.mockRejectedValue(error);

    expect(await procesar({ attachments: [referencia] })).toMatchObject({ status: estado });
    expect(despachar).not.toHaveBeenCalled();
  });

  it("no envía adjuntos que superan el tope", async () => {
    generar.mockResolvedValue(Buffer.alloc(11));

    expect(await procesar({ attachments: [referencia] })).toMatchObject({ status: "FAILED" });
  });
});
