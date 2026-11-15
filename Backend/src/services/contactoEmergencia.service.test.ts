import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError } from "../errors/app.error";
import * as service from "./contactoEmergencia.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.contactoEmergencia.findMany);
const findFirst = vi.mocked(prisma.contactoEmergencia.findFirst);
const findUniqueOrThrow = vi.mocked(prisma.contactoEmergencia.findUniqueOrThrow);
const count = vi.mocked(prisma.contactoEmergencia.count);
const create = vi.mocked(prisma.contactoEmergencia.create);
const update = vi.mocked(prisma.contactoEmergencia.update);
const remove = vi.mocked(prisma.contactoEmergencia.delete);

const alcanceRestringido = { cursosIds: [1], cursadasIds: [1], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  findUniqueOrThrow.mockReset();
  count.mockReset().mockResolvedValue(0);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("contactoEmergencia.service", () => {
  it("getAll aplica filtroEstudianteDni según el alcance", async () => {
    await service.getAll(alcanceRestringido);

    expect(findMany).toHaveBeenCalledWith({
      where: { estudianteDni: { in: [45000001] } },
      include: { estudiante: true },
    });
  });

  it("getById fuera de alcance lanza NoEncontradoError (404)", async () => {
    findFirst.mockResolvedValue(null);

    await expect(service.getById(3, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
  });

  it("desactivar y remove lanzan ConflictoError (409) si es el último contacto activo", async () => {
    findFirst.mockResolvedValue({ id: 3 } as never);
    findUniqueOrThrow.mockResolvedValue({ estudianteDni: 45000001, activo: true } as never);
    count.mockResolvedValue(0);

    await expect(service.desactivar(3, alcanceRestringido)).rejects.toThrow(ConflictoError);
    await expect(service.remove(3, alcanceRestringido)).rejects.toThrow(ConflictoError);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("desactivar procede cuando el estudiante tiene otro contacto activo", async () => {
    findFirst.mockResolvedValue({ id: 3 } as never);
    findUniqueOrThrow.mockResolvedValue({ estudianteDni: 45000001, activo: true } as never);
    count.mockResolvedValue(1);

    await service.desactivar(3, alcanceRestringido);

    expect(update).toHaveBeenCalledWith({ where: { id: 3 }, data: { activo: false } });
  });
});
