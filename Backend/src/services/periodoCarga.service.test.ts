import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./periodoCarga.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.periodoCarga.findMany);
const findUnique = vi.mocked(prisma.periodoCarga.findUnique);
const create = vi.mocked(prisma.periodoCarga.create);
const update = vi.mocked(prisma.periodoCarga.update);
const remove = vi.mocked(prisma.periodoCarga.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("periodoCarga.service", () => {
  it("getAll incluye cicloLectivo", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({ include: { cicloLectivo: true } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove delegan en Prisma", async () => {
    const dato = {
      cicloLectivoId: 1,
      fechaIni: "2026-04-01",
      fechaFin: "2026-04-15",
      tipo: "Numerica" as const,
      descripcion: "1er Trimestre",
    };
    await service.create(dato);
    await service.update(1, dato);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
