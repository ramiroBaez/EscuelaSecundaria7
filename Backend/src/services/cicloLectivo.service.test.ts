import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./cicloLectivo.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.cicloLectivo.findMany);
const findUnique = vi.mocked(prisma.cicloLectivo.findUnique);
const create = vi.mocked(prisma.cicloLectivo.create);
const update = vi.mocked(prisma.cicloLectivo.update);
const updateMany = vi.mocked(prisma.cicloLectivo.updateMany);
const remove = vi.mocked(prisma.cicloLectivo.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  updateMany.mockReset().mockResolvedValue({ count: 1 });
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("cicloLectivo.service", () => {
  it("getById inexistente lanza NoEncontradoError (404)", async () => {
    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
  });

  it("create con actual: true desmarca los otros ciclos actuales antes de crear", async () => {
    const dato = { fechaIni: "2027-03-01", fechaFin: "2027-12-15", actual: true };

    await service.create(dato);

    expect(updateMany).toHaveBeenCalledWith({ where: { actual: true }, data: { actual: false } });
    expect(create).toHaveBeenCalledWith({ data: dato });
  });

  it("create con actual: false no toca los demás ciclos", async () => {
    const dato = { fechaIni: "2025-03-01", fechaFin: "2025-12-15", actual: false };

    await service.create(dato);

    expect(updateMany).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith({ data: dato });
  });

  it("update con actual: true desmarca los demás ciclos excepto el editado", async () => {
    await service.update(3, { actual: true });

    expect(updateMany).toHaveBeenCalledWith({
      where: { actual: true, id: { not: 3 } },
      data: { actual: false },
    });
    expect(update).toHaveBeenCalledWith({ where: { id: 3 }, data: { actual: true } });
  });

  it("remove rechaza borrar el ciclo lectivo actual (409)", async () => {
    vi.mocked(prisma.cicloLectivo.findUnique).mockResolvedValue({ id: 3, actual: true } as never);

    await expect(service.remove(3)).rejects.toThrow("No se puede eliminar el ciclo lectivo actual");
    expect(remove).not.toHaveBeenCalled();
  });

  it("desactivar marca actual: false y remove borra por id", async () => {
    vi.mocked(prisma.cicloLectivo.findUnique).mockResolvedValue({ id: 3, actual: false } as never);

    await service.desactivar(3);
    await service.remove(3);

    expect(update).toHaveBeenCalledWith({ where: { id: 3 }, data: { actual: false } });
    expect(remove).toHaveBeenCalledWith({ where: { id: 3 } });
  });
});

describe("cicloLectivo.service: copiar las cursadas", () => {
  const dato = { fechaIni: "2027-03-01", fechaFin: "2027-12-15", actual: false, copiarCursadasAnteriores: true };

  it("sin ciclo anterior no crea nada", async () => {
    vi.mocked(prisma.cicloLectivo.findFirst).mockResolvedValueOnce(null);

    await expect(service.create(dato)).rejects.toThrow("No hay un ciclo lectivo anterior");
    expect(create).not.toHaveBeenCalled();
  });

  it("no le pasa las opciones de copia a la base", async () => {
    vi.mocked(prisma.cicloLectivo.findFirst).mockResolvedValueOnce({ id: 7 } as never);

    const res = await service.create(dato);

    expect(create).toHaveBeenCalledWith({ data: { fechaIni: "2027-03-01", fechaFin: "2027-12-15", actual: false } });
    expect(res.clonacion).toEqual({ cicloOrigenId: 7, cursadasCreadas: 0, horariosCreados: 0, omitidas: [] });
  });
});
