import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import * as service from "./asignacionHoraria.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.asignacionHoraria.findMany);
const findUnique = vi.mocked(prisma.asignacionHoraria.findUnique);
const findFirst = vi.mocked(prisma.asignacionHoraria.findFirst);
const create = vi.mocked(prisma.asignacionHoraria.create);
const update = vi.mocked(prisma.asignacionHoraria.update);
const remove = vi.mocked(prisma.asignacionHoraria.delete);
const bloqueCount = vi.mocked(prisma.bloqueHorario.count);

const baseProfesor = {
  personalId: 1,
  titularId: null,
  fechaIni: "2026-03-01",
  fechaFin: "2026-12-15",
  tipoCargo: "Profesor" as const,
  situacionRevista: "Titular" as const,
};

const basePreceptor = {
  personalId: 2,
  titularId: null,
  fechaIni: "2026-03-01",
  fechaFin: null,
  tipoCargo: "Preceptor" as const,
  situacionRevista: "Titular" as const,
  cursoIds: [5],
};

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
  bloqueCount.mockReset().mockResolvedValue(0);
  // Una asignación nueva exige un personal existente y activo.
  vi.mocked(prisma.personal.findUnique).mockReset().mockResolvedValue({ activo: true } as never);
});

describe("asignacionHoraria.service", () => {
  it("getAll solicita los includes de listado", async () => {
    await service.getAll();

    expect(findMany).toHaveBeenCalledWith({
      include: {
        personal: true,
        titular: true,
        bloquesHorarios: true,
        cursos: true,
      },
    });
  });

  it("getById con id inexistente lanza NoEncontradoError (404)", async () => {
    findUnique.mockResolvedValue(null);

    await expect(service.getById(999)).rejects.toThrow(NoEncontradoError);
  });

  it("create rechaza cuando fechaFin < fechaIni (400)", async () => {
    await expect(
      service.create({
        ...baseProfesor,
        fechaIni: "2026-06-01",
        fechaFin: "2026-05-01",
      }),
    ).rejects.toThrow(SolicitudInvalidaError);
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza asignar un cargo a un personal dado de baja (409)", async () => {
    vi.mocked(prisma.personal.findUnique).mockResolvedValue({ activo: false } as never);

    await expect(service.create(basePreceptor)).rejects.toThrow(ConflictoError);
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza una suplencia con fechas fuera de las del titular (400)", async () => {
    findUnique.mockResolvedValue({
      id: 9,
      situacionRevista: "Titular",
      fechaIni: "2026-04-01",
      fechaFin: "2026-06-30",
    } as never);

    await expect(
      service.create({ ...baseProfesor, situacionRevista: "Suplente", titularId: 9 }),
    ).rejects.toThrow("Las fechas de la suplencia deben estar dentro de las del titular");
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza Preceptor sin cursoIds (400)", async () => {
    await expect(
      service.create({
        ...basePreceptor,
        cursoIds: [],
      }),
    ).rejects.toThrow("Un Preceptor debe tener al menos un curso a cargo");
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza cursoIds en un cargo que no es Preceptor (400)", async () => {
    await expect(
      service.create({
        ...baseProfesor,
        cursoIds: [1],
      }),
    ).rejects.toThrow("Solo las asignaciones de Preceptor tienen cursos a cargo");
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza Profesor con bloques sin cursada asignada (400)", async () => {
    bloqueCount.mockResolvedValue(1);

    await expect(
      service.create({
        ...baseProfesor,
        bloqueHorarioIds: [10, 11],
      }),
    ).rejects.toThrow("Los bloques horarios de un Profesor deben pertenecer a una cursada");
    expect(bloqueCount).toHaveBeenCalledWith({
      where: { id: { in: [10, 11] }, cursadaId: null },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza dos preceptores en el mismo curso y período superpuesto (409)", async () => {
    findFirst.mockResolvedValue({ id: 77 } as never);

    await expect(service.create(basePreceptor)).rejects.toThrow(ConflictoError);
    expect(create).not.toHaveBeenCalled();
  });

  it("create permite Preceptor cuando no hay período superpuesto y conecta bloques y cursos", async () => {
    findFirst.mockResolvedValue(null);

    await service.create({
      ...basePreceptor,
      bloqueHorarioIds: [1, 2],
      cursoIds: [5, 6],
    });

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        tipoCargo: "Preceptor",
        bloquesHorarios: { connect: [{ id: 1 }, { id: 2 }] },
        cursos: { connect: [{ id: 5 }, { id: 6 }] },
      }),
      include: {
        personal: true,
        titular: true,
        bloquesHorarios: true,
        cursos: true,
      },
    });
  });

  it("update con id inexistente lanza NoEncontradoError (404)", async () => {
    findUnique.mockResolvedValue(null);

    await expect(service.update(999, { fechaFin: "2026-10-01" })).rejects.toThrow(NoEncontradoError);
    expect(update).not.toHaveBeenCalled();
  });

  it("update rechaza que una asignación se cubra a sí misma (titularId === id)", async () => {
    findUnique.mockResolvedValue({
      id: 4,
      tipoCargo: "Profesor",
      fechaIni: "2026-03-01",
      fechaFin: null,
      titularId: null,
      bloquesHorarios: [],
      cursos: [],
    } as never);

    await expect(service.update(4, { titularId: 4 })).rejects.toThrow(
      "Una asignación no puede cubrirse a sí misma",
    );
    expect(update).not.toHaveBeenCalled();
  });

  it("update combina datos parciales con lo guardado antes de validar", async () => {
    findUnique.mockResolvedValue({
      id: 4,
      tipoCargo: "Preceptor",
      fechaIni: "2026-05-01",
      fechaFin: null,
      titularId: null,
      bloquesHorarios: [{ id: 1 }],
      cursos: [{ id: 5 }],
    } as never);

    await expect(service.update(4, { fechaFin: "2026-04-01" })).rejects.toThrow(SolicitudInvalidaError);
    expect(update).not.toHaveBeenCalled();

    await service.update(4, { fechaFin: "2026-11-30" });
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 4 },
        data: { fechaFin: "2026-11-30" },
      }),
    );
  });

  it("remove elimina por id", async () => {
    await service.remove(12);

    expect(remove).toHaveBeenCalledWith({ where: { id: 12 } });
  });
});
