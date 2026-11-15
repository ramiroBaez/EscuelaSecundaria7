import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./aula.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.aula.findMany);
const findUnique = vi.mocked(prisma.aula.findUnique);
const create = vi.mocked(prisma.aula.create);
const update = vi.mocked(prisma.aula.update);
const remove = vi.mocked(prisma.aula.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("aula.service", () => {
  it("getAll llama a findMany", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith();
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("desactivar marca habilitada: false y create/update/remove delegan en Prisma", async () => {
    const dato = { nombre: "Aula 10", capacidad: 30, tipo: "Común" as const, habilitada: true };
    await service.create(dato);
    await service.update(1, dato);
    await service.desactivar(1);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: { habilitada: false } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
