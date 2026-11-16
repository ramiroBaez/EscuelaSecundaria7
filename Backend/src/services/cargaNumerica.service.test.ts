import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import { ALCANCE_TOTAL } from "./alcance.service";
import * as service from "./cargaNumerica.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.cargaNumerica.findMany);
const findFirst = vi.mocked(prisma.cargaNumerica.findFirst);
const create = vi.mocked(prisma.cargaNumerica.create);
const update = vi.mocked(prisma.cargaNumerica.update);
const remove = vi.mocked(prisma.cargaNumerica.delete);

const alcanceProfesor = { cursosIds: [1], cursadasIds: [10, 20], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("cargaNumerica.service", () => {
  it("getAll aplica filtroCargaPorCursada cuando el alcance es acotado", async () => {
    await service.getAll(alcanceProfesor);

    expect(findMany).toHaveBeenCalledWith({
      where: {
        inscripcion: { OR: [{ cursadaId: { in: [10, 20] } }, { cursadaIntensificacionId: { in: [10, 20] } }] },
      },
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

    await expect(service.update(5, { calificacion: 8 }, alcanceProfesor)).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(service.remove(5, alcanceProfesor)).rejects.toThrow(NoEncontradoError);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("create rechaza con 404 una carga sobre una inscripción fuera del alcance del profesor", async () => {
    // La inscripción no es de ninguna de sus cursadas.
    vi.mocked(prisma.inscripcion.findFirst).mockResolvedValue(null);

    await expect(
      service.create({ inscripcionId: 99, periodoCargaId: 2, calificacion: 9, inasistencias: 0 }, alcanceProfesor),
    ).rejects.toThrow(NoEncontradoError);
    expect(vi.mocked(prisma.inscripcion.findFirst)).toHaveBeenCalledWith({
      where: {
        id: 99,
        OR: [{ cursadaId: { in: [10, 20] } }, { cursadaIntensificacionId: { in: [10, 20] } }],
      },
      select: { id: true },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("update rechaza con 404 mover una carga propia a una inscripción fuera del alcance", async () => {
    // La carga 5 está en alcance, pero la inscripción destino no.
    findFirst.mockResolvedValue({ id: 5 } as never);
    vi.mocked(prisma.inscripcion.findFirst).mockResolvedValue(null);

    await expect(service.update(5, { inscripcionId: 99 }, alcanceProfesor)).rejects.toThrow(NoEncontradoError);
    expect(update).not.toHaveBeenCalled();
  });

  it("create, update y remove operan sobre Prisma cuando está en alcance", async () => {
    findFirst.mockResolvedValue({ id: 5 } as never);

    // Reglas de la carga: período del mismo tipo, del ciclo de la cursada y abierto hoy.
    vi.mocked(prisma.periodoCarga.findUnique).mockResolvedValue({
      id: 2,
      descripcion: "Período de prueba",
      tipo: "Numerica",
      cicloLectivoId: 3,
      fechaIni: "2000-01-01",
      fechaFin: "2999-12-31",
    } as never);
    vi.mocked(prisma.inscripcion.findUnique).mockResolvedValue({
      id: 1,
      tipo: "Normal",
      estado: "Regular",
      estudiante: { activo: true },
      cursada: { id: 10, cicloLectivoId: 3, cantidadClases: 0 },
      cursadaIntensificacion: null,
      cargasNumericas: [],
      cargasValorativas: [],
      cargasIntensificacion: [],
    } as never);
    vi.mocked(prisma.cargaNumerica.findUniqueOrThrow).mockResolvedValue({ id: 5, inscripcionId: 1, periodoCargaId: 2 } as never);

    await service.create({
      inscripcionId: 1,
      periodoCargaId: 2,
      calificacion: 9,
      inasistencias: 2,
    });
    await service.update(5, { calificacion: 10 }, alcanceProfesor);
    await service.remove(5, alcanceProfesor);

    expect(create).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith({ where: { id: 5 }, data: { calificacion: 10 } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 5 } });
  });
});
