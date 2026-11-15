import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./cursada.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.cursada.findMany);
const findUnique = vi.mocked(prisma.cursada.findUnique);
const create = vi.mocked(prisma.cursada.create);
const update = vi.mocked(prisma.cursada.update);
const remove = vi.mocked(prisma.cursada.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("cursada.service", () => {
  it("getAll incluye curso, materia, aula y cicloLectivo", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({
      include: { curso: true, materia: true, aula: true, cicloLectivo: true },
    });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove delegan en Prisma", async () => {
    const dato = {
      cantidadClases: 40,
      tipo: "Curricular" as const,
      cursoId: 1,
      materiaId: 2,
      aulaId: 3,
      cicloLectivoId: 4,
    };
    await service.create(dato);
    await service.update(1, dato);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: dato });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
