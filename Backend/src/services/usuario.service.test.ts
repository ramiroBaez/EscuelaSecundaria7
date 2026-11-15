import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";
import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import * as service from "./usuario.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findMany = vi.mocked(prisma.usuario.findMany);
const findUnique = vi.mocked(prisma.usuario.findUnique);
const create = vi.mocked(prisma.usuario.create);
const update = vi.mocked(prisma.usuario.update);
const remove = vi.mocked(prisma.usuario.delete);

beforeEach(() => {
  findMany.mockReset().mockResolvedValue([]);
  findUnique.mockReset().mockResolvedValue(null);
  create.mockReset().mockResolvedValue({ id: 1 } as never);
  update.mockReset().mockResolvedValue({ id: 1 } as never);
  remove.mockReset().mockResolvedValue({ id: 1 } as never);
});

describe("usuario.service", () => {
  it("getAll omite la contraseña e incluye personal", async () => {
    await service.getAll();

    expect(findMany).toHaveBeenCalledWith({
      include: { personal: true },
      omit: { contrasenia: true },
    });
  });

  it("getById con id inexistente lanza NoEncontradoError (404)", async () => {
    findUnique.mockResolvedValue(null);

    await expect(service.getById(99)).rejects.toThrow(NoEncontradoError);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 99 },
      include: { personal: true, roles: true },
      omit: { contrasenia: true },
    });
  });

  it("create hashea la contraseña y omite contrasenia en la respuesta", async () => {
    await service.create({ personalId: 2, contrasenia: "Clave1234", activo: true });

    const arg = create.mock.calls[0][0];
    expect(arg.omit).toEqual({ contrasenia: true });
    expect(arg.include).toEqual({ personal: true });
    expect(arg.data.contrasenia).not.toBe("Clave1234");
    expect(await bcrypt.compare("Clave1234", arg.data.contrasenia)).toBe(true);
  });

  it("update con contraseña nueva la re-hashea; sin contraseña no la toca", async () => {
    await service.update(5, { activo: true });
    expect(update.mock.calls[0][0].data).toEqual({ activo: true });

    await service.update(5, { contrasenia: "NuevaClave1" });
    const dataConPass = update.mock.calls[1][0].data;
    expect(typeof dataConPass.contrasenia).toBe("string");
    expect(dataConPass.contrasenia).not.toBe("NuevaClave1");
    expect(await bcrypt.compare("NuevaClave1", dataConPass.contrasenia as string)).toBe(true);
  });

  it("desactivar realiza baja lógica (activo: false) sin borrar", async () => {
    await service.desactivar(7);

    expect(update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { activo: false },
      omit: { contrasenia: true },
      include: { personal: true },
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it("remove realiza borrado físico omitiendo contrasenia", async () => {
    await service.remove(7);

    expect(remove).toHaveBeenCalledWith({
      where: { id: 7 },
      omit: { contrasenia: true },
      include: { personal: true },
    });
  });
});
