import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./matricula.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.matricula.findMany);
const findFirst = vi.mocked(prisma.matricula.findFirst);
const create = vi.mocked(prisma.matricula.create);
const update = vi.mocked(prisma.matricula.update);
const remove = vi.mocked(prisma.matricula.delete);

const alcanceRestringido = { cursosIds: [4, 5], cursadasIds: [10], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("matricula.service", () => {
  it("getAll aplica filtroCurso según alcance", async () => {
    await service.getAll(alcanceRestringido);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        cursoId: { in: [4, 5] },
        estudianteDni: { in: [45000001] },
        cicloLectivo: { actual: true },
      },
      include: { estudiante: true, curso: true, cicloLectivo: true },
    });
  });

  it("getById, update y remove fuera de alcance lanzan NoEncontradoError (404)", async () => {
    await expect(service.getById(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    await expect(service.update(99, { fecha: "2026-03-02" }, alcanceRestringido)).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(service.remove(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove operan sobre Prisma cuando está en alcance", async () => {
    findFirst.mockResolvedValue({ id: 7 } as never);
    const dato = { estudianteDni: 45000001, cursoId: 4, cicloLectivoId: 1, fecha: "2026-03-01" };

    await service.create(dato);
    await service.update(7, { fecha: "2026-03-02" }, alcanceRestringido);
    await service.remove(7, alcanceRestringido);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 7 }, data: { fecha: "2026-03-02" } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 7 } });
  });
});
