import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./inscripcion.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.inscripcion.findMany);
const findFirst = vi.mocked(prisma.inscripcion.findFirst);
const create = vi.mocked(prisma.inscripcion.create);
const update = vi.mocked(prisma.inscripcion.update);
const remove = vi.mocked(prisma.inscripcion.delete);

const alcanceRestringido = { cursosIds: [1], cursadasIds: [10], estudiantesDni: [45000001] };

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findFirst.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("inscripcion.service", () => {
  it("getAll aplica filtroCursada según alcance", async () => {
    await service.getAll(alcanceRestringido);
    expect(findMany).toHaveBeenCalledWith({
      where: { OR: [{ cursadaId: { in: [10] } }, { cursadaIntensificacionId: { in: [10] } }] },
      include: { estudiante: true, cursada: true, cursadaIntensificacion: true },
    });
  });

  it("getById, update y remove fuera de alcance lanzan NoEncontradoError (404)", async () => {
    await expect(service.getById(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    await expect(service.update(99, { estado: "Aprobada" }, alcanceRestringido)).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(service.remove(99, alcanceRestringido)).rejects.toThrow(NoEncontradoError);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("create rechaza Intensifica sin cursada de intensificación o con la misma cursada (400)", async () => {
    const base = {
      estudianteDni: 45000001,
      cursadaId: 10,
      tipo: "Intensifica" as const,
      estado: "Regular" as const,
      fecha: "2026-03-01",
      notaFinal: null,
    };

    await expect(service.create({ ...base, cursadaIntensificacionId: null })).rejects.toThrow(
      "requiere la cursada de intensificación",
    );
    await expect(service.create({ ...base, cursadaIntensificacionId: 10 })).rejects.toThrow(
      "debe ser distinta de la cursada",
    );
    expect(create).not.toHaveBeenCalled();
  });

  it("create rechaza a un estudiante sin matrícula en el ciclo de la cursada (409)", async () => {
    vi.mocked(prisma.estudiante.findUnique).mockResolvedValue({ dni: 45000001, activo: true, estado: "Regular" } as never);
    vi.mocked(prisma.cursada.findUnique).mockResolvedValue({ id: 10, cicloLectivoId: 4 } as never);
    vi.mocked(prisma.matricula.findFirst).mockResolvedValue(null);

    await expect(
      service.create({
        estudianteDni: 45000001,
        cursadaId: 10,
        tipo: "Normal",
        estado: "Regular",
        fecha: "2026-03-01",
        cursadaIntensificacionId: null,
        notaFinal: null,
      }),
    ).rejects.toThrow("no está matriculado");
    expect(create).not.toHaveBeenCalled();
  });

  it("create, update y remove operan sobre Prisma cuando está en alcance", async () => {
    findFirst.mockResolvedValue({ id: 5 } as never);
    const dato = {
      estudianteDni: 45000001,
      cursadaId: 10,
      tipo: "Normal" as const,
      estado: "Regular" as const,
      fecha: "2026-03-01",
      cursadaIntensificacionId: null,
      notaFinal: null,
    };

    // Alta: estudiante activo y matriculado en el ciclo de la cursada.
    vi.mocked(prisma.estudiante.findUnique).mockResolvedValue({ dni: 45000001, activo: true, estado: "Regular" } as never);
    vi.mocked(prisma.cursada.findUnique).mockResolvedValue({ id: 10, cicloLectivoId: 4 } as never);
    vi.mocked(prisma.matricula.findFirst).mockResolvedValue({ id: 1 } as never);
    vi.mocked(prisma.inscripcion.findUniqueOrThrow).mockResolvedValue({ ...dato, id: 5 } as never);

    await service.create(dato);
    await service.update(5, { estado: "Aprobada" }, alcanceRestringido);
    await service.remove(5, alcanceRestringido);

    expect(create).toHaveBeenCalledWith({ data: dato });
    expect(update).toHaveBeenCalledWith({ where: { id: 5 }, data: { estado: "Aprobada" } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 5 } });
  });
});
