import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./mesasDeExamen.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.mesasDeExamen.findMany);
const findUnique = vi.mocked(prisma.mesasDeExamen.findUnique);
const create = vi.mocked(prisma.mesasDeExamen.create);
const update = vi.mocked(prisma.mesasDeExamen.update);
const remove = vi.mocked(prisma.mesasDeExamen.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("mesasDeExamen.service", () => {
  it("getAll incluye materia, personal y cicloLectivo", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({
      include: { materia: true, personal: true, cicloLectivo: true },
    });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove delegan en Prisma", async () => {
    const dato = {
      fecha: "2026-12-10",
      hora: "08:30",
      materiaId: 1,
      personalId: 2,
      cicloLectivoId: 3,
      cupo: 25,
    };
    await service.create(dato);
    await service.update(1, dato);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
