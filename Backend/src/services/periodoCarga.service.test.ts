import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError } from "../errors/app.error";
import * as service from "./periodoCarga.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.periodoCarga.findMany);
const findUnique = vi.mocked(prisma.periodoCarga.findUnique);
const findFirst = vi.mocked(prisma.periodoCarga.findFirst);
const create = vi.mocked(prisma.periodoCarga.create);
const update = vi.mocked(prisma.periodoCarga.update);
const remove = vi.mocked(prisma.periodoCarga.delete);

const datoBase = {
  cicloLectivoId: 1,
  fechaIni: "2026-04-01",
  fechaFin: "2026-04-15",
  tipo: "Numerica" as const,
  descripcion: "1er Trimestre",
};

beforeEach(() => {
  vi.clearAllMocks();
  findMany.mockResolvedValue([]);
  findUnique.mockResolvedValue(null);
  findFirst.mockResolvedValue(null);
  create.mockResolvedValue({ id: 1 } as never);
  update.mockResolvedValue({ id: 1 } as never);
  remove.mockResolvedValue({ id: 1 } as never);
});

describe("periodoCarga.service", () => {
  it("getAll incluye cicloLectivo", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({ include: { cicloLectivo: true } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create y update rechazan superposición solo entre períodos del mismo tipo y ciclo (409)", async () => {
    findFirst.mockResolvedValueOnce({ id: 8 } as never);
    await expect(service.create(datoBase)).rejects.toThrow(ConflictoError);
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          cicloLectivoId: 1,
          tipo: "Numerica",
        }),
      }),
    );
    expect(create).not.toHaveBeenCalled();

    // Si no hay superposición del mismo tipo (p. ej. otro tipo), crea normalmente.
    await service.create({ ...datoBase, tipo: "Intensificacion" });
    expect(create).toHaveBeenCalledTimes(1);

    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);
    findFirst.mockResolvedValueOnce({ id: 8 } as never);
    await expect(service.update(1, { fechaFin: "2026-05-01" })).rejects.toThrow("mismo tipo");
    expect(update).not.toHaveBeenCalled();
  });

  it("create, update y remove delegan en Prisma", async () => {
    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);

    await service.create(datoBase);
    await service.update(1, datoBase);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: datoBase });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: datoBase });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
