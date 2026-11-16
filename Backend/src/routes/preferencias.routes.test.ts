import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firmarToken, usuarioDeRol } from "../test/helpers";

vi.mock("../config/prisma", async () =>
  (await import("../test/helpers")).crearModuloPrismaFalso(),
);

const findUnique = vi.mocked(prisma.usuario.findUnique);
const update = vi.mocked(prisma.usuario.update);

const auth = () => ({ Authorization: `Bearer ${firmarToken(1)}` });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("PUT /api/auth/yo/preferencias", () => {
  it.each(["Administrador", "Docente", "Preceptor"])(
    "lo puede usar cualquier usuario autenticado (%s)",
    async (rol) => {
      findUnique.mockResolvedValueOnce(usuarioDeRol(rol) as never);
      update.mockResolvedValueOnce({ temaOscuro: true, tamanioTexto: "grande" } as never);

      const res = await request(app)
        .put("/api/auth/yo/preferencias")
        .set(auth())
        .send({ temaOscuro: true, tamanioTexto: "grande" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ temaOscuro: true, tamanioTexto: "grande" });
      expect(update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 1 }, data: { temaOscuro: true, tamanioTexto: "grande" } }),
      );
    },
  );

  it("rechaza un tamaño de letra inválido y campos ajenos (schema estricto)", async () => {
    findUnique.mockResolvedValue(usuarioDeRol("Docente") as never);

    const invalido = await request(app)
      .put("/api/auth/yo/preferencias")
      .set(auth())
      .send({ tamanioTexto: "gigante" });
    const ajeno = await request(app)
      .put("/api/auth/yo/preferencias")
      .set(auth())
      .send({ activo: false });

    expect(invalido.status).toBe(400);
    expect(ajeno.status).toBe(400);
    expect(update).not.toHaveBeenCalled();
  });

  it("sin token responde 401", async () => {
    const res = await request(app).put("/api/auth/yo/preferencias").send({ temaOscuro: true });
    expect(res.status).toBe(401);
  });
});
