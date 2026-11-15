import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./personal.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.personal.findMany);
const findUnique = vi.mocked(prisma.personal.findUnique);
const create = vi.mocked(prisma.personal.create);
const update = vi.mocked(prisma.personal.update);
const remove = vi.mocked(prisma.personal.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("personal.service", () => {
  it("getAll llama a findMany", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({ include: { usuario: { select: { id: true, activo: true } } } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update, desactivar y remove delegan en Prisma", async () => {
    const dato = {
      dni: 30111222,
      cuil: "20-30111222-3",
      nombre: "Juan",
      apellido: "Pérez",
      fechaIngreso: "2020-03-01",
      telefono: "1122334455",
      email: "jperez@ees7.edu.ar",
      activo: true,
    };
    vi.mocked(prisma.personal.findUnique).mockResolvedValue({ id: 1, usuario: null } as never);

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
