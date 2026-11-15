import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./curso.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.curso.findMany);
const findUnique = vi.mocked(prisma.curso.findUnique);
const create = vi.mocked(prisma.curso.create);
const update = vi.mocked(prisma.curso.update);
const remove = vi.mocked(prisma.curso.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("curso.service", () => {
  it("getAll incluye orientacion", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({ include: { orientacion: true } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update, desactivar y remove delegan en Prisma", async () => {
    const dato = { nivel: 1, nombre: "1° A", turno: "Maniana" as const, activo: true, orientacionId: null };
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
