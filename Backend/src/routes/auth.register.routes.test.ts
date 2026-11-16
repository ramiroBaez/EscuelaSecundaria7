import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firmarToken, usuarioDeRol } from "../test/helpers";

vi.mock("../config/prisma", async () =>
  (await import("../test/helpers")).crearModuloPrismaFalso(),
);

const usuarioFindUnique = vi.mocked(prisma.usuario.findUnique);
const personalFindUnique = vi.mocked(prisma.personal.findUnique);
const rolFindMany = vi.mocked(prisma.rol.findMany);
const usuarioCreate = vi.mocked(prisma.usuario.create);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/auth/register", () => {
  const bodyValido = {
    email: "nuevo@ees7.edu.ar",
    contrasenia: "ClaveSegura1",
    roles: ["Docente"],
  };

  it("sin token responde 401", async () => {
    const res = await request(app).post("/api/auth/register").send(bodyValido);

    expect(res.status).toBe(401);
  });

  it("con rol sin permiso (Docente) responde 403", async () => {
    usuarioFindUnique.mockResolvedValueOnce(usuarioDeRol("Docente") as never);

    const res = await request(app)
      .post("/api/auth/register")
      .set("Authorization", `Bearer ${firmarToken(1)}`)
      .send(bodyValido);

    expect(res.status).toBe(403);
  });

  it("con body inválido como Administrador responde 400", async () => {
    usuarioFindUnique.mockResolvedValueOnce(usuarioDeRol("Administrador") as never);

    const res = await request(app)
      .post("/api/auth/register")
      .set("Authorization", `Bearer ${firmarToken(1)}`)
      .send({ email: "mal", contrasenia: "123", roles: [] });

    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Datos inválidos");
  });

  it("con Administrador y datos válidos responde 201 sin contraseña en el body", async () => {
    usuarioFindUnique.mockResolvedValueOnce(usuarioDeRol("Administrador") as never);
    personalFindUnique.mockResolvedValueOnce({
      id: 10,
      email: "nuevo@ees7.edu.ar",
      usuario: null,
    } as never);
    rolFindMany.mockResolvedValueOnce([{ id: 7, nombre: "Docente" }] as never);
    usuarioCreate.mockResolvedValueOnce({
      id: 50,
      personalId: 10,
      activo: true,
      temaOscuro: false,
      tamanioTexto: "normal",
      contrasenia: "hash",
      personal: { email: "nuevo@ees7.edu.ar", nombre: "Sofía", apellido: "Ruiz" },
      roles: [{ nombre: "Docente", permisos: [{ codigo: "p1" }] }],
    } as never);

    const res = await request(app)
      .post("/api/auth/register")
      .set("Authorization", `Bearer ${firmarToken(1)}`)
      .send(bodyValido);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: 50,
      personalId: 10,
      email: "nuevo@ees7.edu.ar",
      nombre: "Sofía",
      apellido: "Ruiz",
      roles: ["Docente"],
      permisos: ["p1"],
      preferencias: { temaOscuro: false, tamanioTexto: "normal" },
    });
    expect(res.body).not.toHaveProperty("contrasenia");
  });
});

describe("GET /api/auth/yo", () => {
  it("sin token responde 401", async () => {
    const res = await request(app).get("/api/auth/yo");

    expect(res.status).toBe(401);
  });

  it("con token válido responde 200 con la identidad y permisos", async () => {
    usuarioFindUnique.mockResolvedValueOnce(usuarioDeRol("Preceptor") as never);

    const res = await request(app)
      .get("/api/auth/yo")
      .set("Authorization", `Bearer ${firmarToken(1)}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      email: "usuario1@ees7.edu.ar",
      roles: ["Preceptor"],
    });
  });
});
