import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { ConflictoError, NoEncontradoError } from "../errors/app.error";
import * as service from "./inscripcionMesa.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.inscripcionMesa.findMany);
const findUnique = vi.mocked(prisma.inscripcionMesa.findUnique);
const count = vi.mocked(prisma.inscripcionMesa.count);
const create = vi.mocked(prisma.inscripcionMesa.create);
const update = vi.mocked(prisma.inscripcionMesa.update);
const remove = vi.mocked(prisma.inscripcionMesa.delete);

const datoBase = {
  mesaId: 1,
  estudianteDni: 45000001,
  fechaInscripcion: "2026-12-01",
  nota: null,
  asistio: false,
};

function mockMesaYElegible({ fecha = "2999-12-10", cupo = 10, materiaId = 5 } = {}) {
  vi.mocked(prisma.mesasDeExamen.findUnique).mockResolvedValue({ id: 1, materiaId, fecha, cupo } as never);
  vi.mocked(prisma.estudiante.findUnique).mockResolvedValue({ dni: 45000001, activo: true, estado: "Egresado" } as never);
  vi.mocked(prisma.inscripcion.findMany).mockResolvedValue([{ estado: "Desaprobado", cursada: { materiaId } }] as never);
  count.mockResolvedValue(0);
}

beforeEach(() => {
  vi.clearAllMocks();
  findMany.mockResolvedValue([]);
  findUnique.mockResolvedValue(null);
  count.mockResolvedValue(0);
  create.mockResolvedValue({ id: 1 } as never);
  update.mockResolvedValue({ id: 1 } as never);
  remove.mockResolvedValue({ id: 1 } as never);
});

describe("inscripcionMesa.service", () => {
  it("getAll incluye mesa y estudiante", async () => {
    await service.getAll();
    expect(findMany).toHaveBeenCalledWith({ include: { mesa: true, estudiante: true } });
  });

  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create rechaza si la mesa no tiene cupo (409) o si hay nota sin asistencia (400)", async () => {
    vi.mocked(prisma.mesasDeExamen.findUnique).mockResolvedValue({ id: 1, materiaId: 5, fecha: "2999-12-10", cupo: 2 } as never);
    count.mockResolvedValue(2);

    await expect(service.create(datoBase)).rejects.toThrow("no tiene cupo disponible");
    await expect(service.create({ ...datoBase, nota: 8 })).rejects.toThrow("si el estudiante no asistió");
    expect(create).not.toHaveBeenCalled();
  });

  it("create exige egresado activo, que adeude la materia y máximo 3 previas en la misma fecha", async () => {
    mockMesaYElegible();

    // No es egresado o está inactivo
    vi.mocked(prisma.estudiante.findUnique).mockResolvedValueOnce({ dni: 45000001, activo: true, estado: "Regular" } as never);
    await expect(service.create(datoBase)).rejects.toThrow("egresados activos");

    vi.mocked(prisma.estudiante.findUnique).mockResolvedValueOnce({ dni: 45000001, activo: false, estado: "Egresado" } as never);
    await expect(service.create(datoBase)).rejects.toThrow("egresados activos");

    // No adeuda la materia (ya aprobada o nunca desaprobada)
    vi.mocked(prisma.inscripcion.findMany).mockResolvedValueOnce([{ estado: "Aprobada", cursada: { materiaId: 5 } }] as never);
    await expect(service.create(datoBase)).rejects.toThrow("no adeuda esta materia");

    // Ya tiene 3 mesas en la misma fecha
    count.mockResolvedValueOnce(0).mockResolvedValueOnce(3);
    await expect(service.create(datoBase)).rejects.toThrow("máximo de 3 materias previas");
    expect(create).not.toHaveBeenCalled();
  });

  it("update con nota >= 4 marca la inscripción adeudada como Aprobada con esa nota final", async () => {
    mockMesaYElegible({ materiaId: 5 });
    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);
    vi.mocked(prisma.inscripcion.findFirst).mockResolvedValue({ id: 77 } as never);

    await service.update(1, { asistio: true, nota: 4 });

    expect(vi.mocked(prisma.inscripcion.update)).toHaveBeenCalledWith({
      where: { id: 77 },
      data: { estado: "Aprobada", notaFinal: 4 },
    });
  });

  it("update con nota < 4 no aprueba la materia adeudada", async () => {
    mockMesaYElegible({ materiaId: 5 });
    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);

    await service.update(1, { asistio: true, nota: 3 });

    expect(vi.mocked(prisma.inscripcion.findFirst)).not.toHaveBeenCalled();
    expect(vi.mocked(prisma.inscripcion.update)).not.toHaveBeenCalled();
  });

  it("remove rechaza dar de baja después de la fecha de la mesa (409)", async () => {
    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);
    vi.mocked(prisma.mesasDeExamen.findUnique).mockResolvedValue({ id: 1, fecha: "2000-01-01" } as never);

    await expect(service.remove(1)).rejects.toThrow(ConflictoError);
    expect(remove).not.toHaveBeenCalled();
  });

  it("create, update y remove delegan en Prisma", async () => {
    mockMesaYElegible();
    findUnique.mockResolvedValue({ id: 1, ...datoBase } as never);

    await service.create(datoBase);
    await service.update(1, datoBase);
    await service.remove(1);

    expect(create).toHaveBeenCalledWith({ data: datoBase });
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: datoBase });
    expect(remove).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
