import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./materia.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.materia.findMany);
const findUnique = vi.mocked(prisma.materia.findUnique);
const create = vi.mocked(prisma.materia.create);
const update = vi.mocked(prisma.materia.update);
const remove = vi.mocked(prisma.materia.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("materia.service", () => {
  it("getAll aplica filtros opcionales de nivel y activo", async () => {
    await service.getAll({ nivel: 3, activo: true });
    expect(findMany).toHaveBeenCalledWith({ where: { nivel: 3, activo: true } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update, desactivar y remove delegan en Prisma", async () => {
    const dato = { nombre: "Matemática", nivel: 2, activo: true };
    await service.create(dato);
    await service.update(1, dato);
    await service.desactivar(1);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: { activo: false } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
