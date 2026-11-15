import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./inscripcionMesa.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.inscripcionMesa.findMany);
const findUnique = vi.mocked(prisma.inscripcionMesa.findUnique);
const create = vi.mocked(prisma.inscripcionMesa.create);
const update = vi.mocked(prisma.inscripcionMesa.update);
const remove = vi.mocked(prisma.inscripcionMesa.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("inscripcionMesa.service", () => {
  it("getAll incluye mesa y estudiante", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({ include: { mesa: true, estudiante: true } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove delegan en Prisma", async () => {
    const dato = {
      mesaId: 1,
      estudianteDni: 45000001,
      fechaInscripcion: "2026-12-01",
      nota: null,
      asistio: false,
    };
    await service.create(dato);
    await service.update(1, dato);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
