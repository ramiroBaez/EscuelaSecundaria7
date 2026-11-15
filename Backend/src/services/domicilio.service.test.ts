import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import { ALCANCE_TOTAL } from "./alcance.service";
import * as service from "./domicilio.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.domicilio.findMany);
const findFirst = vi.mocked(prisma.domicilio.findFirst);
const create = vi.mocked(prisma.domicilio.create);
const update = vi.mocked(prisma.domicilio.update);
const remove = vi.mocked(prisma.domicilio.delete);

const alcanceRestringido = { cursosIds: [1], cursadasIds: [1], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("domicilio.service", () => {
  it("getAll con alcance restringido filtra por estudiantes dentro del alcance", async () => {
    await service.getAll(alcanceRestringido);

    expect(findMany).toHaveBeenCalledWith({
      where: { estudiantes: { some: { dni: { in: [45000001] } } } },
      include: { estudiantes: true },
    });
  });

  it("getAll con ALCANCE_TOTAL no agrega filtros", async () => {
    await service.getAll(ALCANCE_TOTAL);

    expect(findMany).toHaveBeenCalledWith({
      where: {},
      include: { estudiantes: true },
    });
  });

  it("getById, update y remove fuera de alcance lanzan NoEncontradoError (404)", async () => {
    findFirst.mockResolvedValue(null);

    await expect(service.getById(8, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    await expect(service.update(8, { calle: "Belgrano" }, alcanceRestringido)).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(service.remove(8, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("create, update y remove llaman a Prisma cuando está en alcance", async () => {
    findFirst.mockResolvedValue({ id: 8 } as never);
    await service.create({ calle: "San Martín", numero: 100 });
    await service.update(8, { numero: 200 }, alcanceRestringido);
    await service.remove(8, alcanceRestringido);

    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith({ where: { id: 8 }, data: { numero: 200 } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 8 } });
  });
});
