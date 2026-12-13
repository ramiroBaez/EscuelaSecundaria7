import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { mailService } from "./mail.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const createManyAndReturn = vi.fn();
const findUnique = vi.mocked(prisma.mailSuppression.findUnique);

beforeEach(() => {
  prisma.mailJob.createManyAndReturn = createManyAndReturn;
  createManyAndReturn.mockReset().mockResolvedValue([{ id: 1, status: "PENDING" }]);
  findUnique.mockReset().mockResolvedValue(null);
});

const correo = { to: "Destino@Ejemplo.com", subject: "Aviso", text: "Hola" };

describe("mailService.enqueue", () => {
  it("encola con el destinatario en minúsculas y los intentos configurados", async () => {
    expect(await mailService.enqueue(correo)).toEqual({ id: 1, status: "PENDING" });
    expect(createManyAndReturn.mock.calls[0][0].data[0]).toMatchObject({
      to: "destino@ejemplo.com",
      status: "PENDING",
      maxAttempts: 6,
    });
  });

  it("un destinatario suprimido se registra como SUPPRESSED", async () => {
    findUnique.mockResolvedValue({ id: 3 } as never);

    await mailService.enqueue(correo);

    expect(createManyAndReturn.mock.calls[0][0].data[0]).toMatchObject({ status: "SUPPRESSED" });
  });

  it("con una clave de idempotencia repetida devuelve el job existente", async () => {
    createManyAndReturn.mockResolvedValue([]);
    vi.mocked(prisma.mailJob.findUniqueOrThrow).mockResolvedValue({ id: 9, status: "SENT" } as never);

    expect(await mailService.enqueue({ ...correo, idempotencyKey: "aviso-1" })).toEqual({ id: 9, status: "SENT" });
  });

  it.each([
    { ...correo, to: "no-es-un-email" },
    { ...correo, subject: "" },
    { to: correo.to, subject: "Sin cuerpo" },
  ])("rechaza %o", async (invalido) => {
    await expect(mailService.enqueue(invalido)).rejects.toThrow();
    expect(createManyAndReturn).not.toHaveBeenCalled();
  });
});
