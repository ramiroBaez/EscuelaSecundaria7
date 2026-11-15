import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import { ALCANCE_TOTAL } from "./alcance.service";
import * as service from "./cargaIntensificacion.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.cargaIntensificacion.findMany);
const findFirst = vi.mocked(prisma.cargaIntensificacion.findFirst);
const create = vi.mocked(prisma.cargaIntensificacion.create);
const update = vi.mocked(prisma.cargaIntensificacion.update);
const remove = vi.mocked(prisma.cargaIntensificacion.delete);

const alcanceProfesor = { cursosIds: [1], cursadasIds: [10], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("cargaIntensificacion.service", () => {
  it("getAll aplica filtroCargaPorCursada cuando el alcance es acotado", async () => {
    await service.getAll(alcanceProfesor);

    expect(findMany).toHaveBeenCalledWith({
      where: { inscripcion: { cursadaId: { in: [10] } } },
      include: { inscripcion: true, periodoCarga: true },
    });
  });

  it("getById con id inexistente o fuera de alcance lanza NoEncontradoError (404)", async () => {
    findFirst.mockResolvedValue(null);

    await expect(service.getById(99, ALCANCE_TOTAL)).rejects.toThrow(NoEncontradoError);
    await expect(service.getById(99, alcanceProfesor)).rejects.toThrow(NoEncontradoError);
  });

  it("update y remove bloquean con 404 si están fuera del alcance del profesor", async () => {
    findFirst.mockResolvedValue(null);

    await expect(service.update(5, { calificacionFinal: 7 }, alcanceProfesor)).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(service.remove(5, alcanceProfesor)).rejects.toThrow(NoEncontradoError);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("create, update y remove operan sobre Prisma cuando está en alcance", async () => {
    findFirst.mockResolvedValue({ id: 5 } as never);

    await service.create({
      inscripcionId: 1,
      periodoCargaId: 2,
      calificacionFinal: 6,
    });
    await service.update(5, { calificacionFinal: 7 }, alcanceProfesor);
    await service.remove(5, alcanceProfesor);

    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith({ where: { id: 5 }, data: { calificacionFinal: 7 } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 5 } });
  });
});
