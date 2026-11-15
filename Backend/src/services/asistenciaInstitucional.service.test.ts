import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./asistenciaInstitucional.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.asistenciaInstitucional.findMany);
const findFirst = vi.mocked(prisma.asistenciaInstitucional.findFirst);
const create = vi.mocked(prisma.asistenciaInstitucional.create);
const update = vi.mocked(prisma.asistenciaInstitucional.update);
const remove = vi.mocked(prisma.asistenciaInstitucional.delete);

const alcanceRestringido = { cursosIds: [1], cursadasIds: [1], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("asistenciaInstitucional.service", () => {
  it("getAll aplica filtroEstudianteDni según alcance", async () => {
    await service.getAll(alcanceRestringido);
    expect(findMany).toHaveBeenCalledWith({
      where: { estudianteDni: { in: [45000001] } },
      include: { estudiante: true },
    });
  });

  it("create y update rechazan con 404 un estudiante fuera del alcance", async () => {
    const fuera = { estudianteDni: 47000000, fecha: "2026-04-10", tipo: "FaltaCompleta" as const, justificada: false };

    await expect(service.create(fuera, alcanceRestringido)).rejects.toThrow(NoEncontradoError);

    // La asistencia 1 está en alcance, pero se la quiere mover a otro estudiante.
    findFirst.mockResolvedValue({ id: 1 } as never);
    await expect(service.update(1, { estudianteDni: 47000000 }, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("getById, update y remove fuera de alcance lanzan NoEncontradoError (404)", async () => {
    await expect(service.getById(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    await expect(service.update(99, { tipo: "FaltaCompleta" }, alcanceRestringido)).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(service.remove(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
  });

  it("create, update y remove operan sobre Prisma cuando está en alcance", async () => {
    findFirst.mockResolvedValue({ id: 4 } as never);
    const dato = {
      estudianteDni: 45000001,
      fecha: "2026-06-15",
      tipo: "AsistenciaCompleta" as const,
      justificada: false,
    };

    await service.create(dato);
    await service.update(4, { justificada: true }, alcanceRestringido);
    await service.remove(4, alcanceRestringido);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 4 }, data: { justificada: true } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 4 } });
  });
});
