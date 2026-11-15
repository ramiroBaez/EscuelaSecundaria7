import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./permiso.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.permiso.findMany);
const findUnique = vi.mocked(prisma.permiso.findUnique);
const create = vi.mocked(prisma.permiso.create);
const update = vi.mocked(prisma.permiso.update);
const remove = vi.mocked(prisma.permiso.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("permiso.service", () => {
  it("getAll llama a findMany", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith();
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove delegan en Prisma", async () => {
    const dato = { codigo: "p999", descripcion: "Permiso de prueba" };
    await service.create(dato);
    await service.update(1, dato);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
