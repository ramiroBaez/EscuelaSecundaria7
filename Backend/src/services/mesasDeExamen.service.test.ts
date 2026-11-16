import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError } from "../errors/app.error";
import * as service from "./mesasDeExamen.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.mesasDeExamen.findMany);
const findUnique = vi.mocked(prisma.mesasDeExamen.findUnique);
const findFirst = vi.mocked(prisma.mesasDeExamen.findFirst);
const create = vi.mocked(prisma.mesasDeExamen.create);
const update = vi.mocked(prisma.mesasDeExamen.update);
const remove = vi.mocked(prisma.mesasDeExamen.delete);

const datoBase = {
  fecha: "2026-12-10",
  hora: "08:30",
  materiaId: 1,
  personalId: 2,
  cicloLectivoId: 3,
  cupo: 25,
};

beforeEach(() => {
  vi.clearAllMocks();
  findMany.mockResolvedValue([]);
  findUnique.mockResolvedValue(null);
  findFirst.mockResolvedValue(null);
  vi.mocked(prisma.inscripcionMesa.count).mockResolvedValue(0);
  create.mockResolvedValue({ id: 1 } as never);
  update.mockResolvedValue({ id: 1 } as never);
  remove.mockResolvedValue({ id: 1 } as never);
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

  it("create y update rechazan docente en dos mesas en la misma fecha y hora (409)", async () => {
    findFirst.mockResolvedValue({ id: 9 } as never);
    await expect(service.create(datoBase)).rejects.toThrow(ConflictoError);
    expect(create).not.toHaveBeenCalled();

    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);
    await expect(service.update(1, { hora: "08:30" })).rejects.toThrow("esa fecha y hora");
    expect(update).not.toHaveBeenCalled();
  });

  it("update rechaza reducir el cupo por debajo de los inscriptos (409)", async () => {
    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);
    vi.mocked(prisma.inscripcionMesa.count).mockResolvedValue(8);

    await expect(service.update(1, { cupo: 7 })).rejects.toThrow("cantidad de inscriptos (8)");
    expect(update).not.toHaveBeenCalled();

    await service.update(1, { cupo: 8 });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: { cupo: 8 } });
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
