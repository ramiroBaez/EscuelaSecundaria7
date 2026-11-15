import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firmarToken, usuarioDeRol } from "../test/helpers";

vi.mock("../config/prisma", async () =>
  (await import("../test/helpers")).crearModuloPrismaFalso(),
);

const findUnique = vi.mocked(prisma.usuario.findUnique);
const findMany = vi.mocked(prisma.usuario.findMany);

function authAdmin() {
  return { Authorization: `Bearer ${firmarToken(1)}` };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Rutas /api/usuarios — privacidad de contraseña", () => {
  it("GET /api/usuarios pide omit: { contrasenia: true } y no expone contrasenia", async () => {
    findUnique.mockResolvedValueOnce(usuarioDeRol("Administrador") as never);
    findMany.mockResolvedValueOnce([
      { id: 1, personalId: 1, activo: true, personal: { email: "a@ees7.edu.ar" } },
    ] as never);

    const res = await request(app).get("/api/usuarios").set(authAdmin());

    expect(res.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ omit: { contrasenia: true } }),
    );
    expect(res.body[0]).not.toHaveProperty("contrasenia");
  });

  it("GET /api/usuarios/:id pide omit: { contrasenia: true } y no expone contrasenia", async () => {
    findUnique
      .mockResolvedValueOnce(usuarioDeRol("Administrador") as never)
      .mockResolvedValueOnce({
        id: 2,
        personalId: 2,
        activo: true,
        personal: { email: "b@ees7.edu.ar" },
        roles: [],
      } as never);

    const res = await request(app).get("/api/usuarios/2").set(authAdmin());

    expect(res.status).toBe(200);
    expect(findUnique).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { id: 2 }, omit: { contrasenia: true } }),
    );
    expect(res.body).not.toHaveProperty("contrasenia");
  });
});
