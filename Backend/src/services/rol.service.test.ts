import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./rol.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.rol.findMany);
const findUnique = vi.mocked(prisma.rol.findUnique);
const create = vi.mocked(prisma.rol.create);
const update = vi.mocked(prisma.rol.update);
const remove = vi.mocked(prisma.rol.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("rol.service", () => {
  it("getAll llama a findMany", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith();
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("update y remove rechazan renombrar o borrar un rol del sistema (409)", async () => {
    vi.mocked(prisma.rol.findUnique).mockResolvedValue({ id: 1, nombre: "Administrador" } as never);

    await expect(service.update(1, { nombre: "Admin" })).rejects.toThrow("no se puede renombrar");
    await expect(service.remove(1)).rejects.toThrow("no se puede eliminar");
  });

  it("create, update y remove delegan en Prisma", async () => {
    const dato = { nombre: "Auxiliar" };
    vi.mocked(prisma.rol.findUnique).mockResolvedValue({ id: 1, nombre: "Auxiliar" } as never);
    await service.create(dato);
    await service.update(1, dato);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
