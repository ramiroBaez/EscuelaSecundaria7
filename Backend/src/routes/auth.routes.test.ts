import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import app from "../app";
import { prisma } from "../config/prisma";

// Sin base de datos: el login solo usa `usuario.findFirst`.
vi.mock("../config/prisma", () => ({
  prisma: { usuario: { findFirst: vi.fn() } },
}));

const findFirst = vi.mocked(prisma.usuario.findFirst);

const EMAIL = "adiaz@ees7.edu.ar";
const CONTRASENIA_CORRECTA = "Correcta1234";
const MENSAJE_CREDENCIALES = "Email o contraseña incorrectos";

let hash: string;

function usuarioDeBase(sobrescribir: Record<string, unknown> = {}) {
  return {
    id: 1,
    personalId: 1,
    activo: true,
    contrasenia: hash,
    personal: { email: EMAIL, nombre: "Ana", apellido: "Díaz", activo: true },
    roles: [{ nombre: "Administrador", permisos: [{ codigo: "p1" }, { codigo: "p2" }] }],
    ...sobrescribir,
  } as never;
}

beforeAll(async () => {
  hash = await bcrypt.hash(CONTRASENIA_CORRECTA, 4);
});

beforeEach(() => {
  findFirst.mockReset();
});

// Test diseñado en clase (Dado / Cuando / Entonces):
//   Dado    un usuario existente (adiaz@ees7.edu.ar, Administrador),
//   Cuando  hace POST /api/auth/login con una contraseña incorrecta,
//   Entonces recibe 401 y { mensaje: "Email o contraseña incorrectos" }
//           (el mismo mensaje que para un email inexistente: no revela qué cuentas existen).
describe("POST /api/auth/login", () => {
  it("con contraseña incorrecta responde 401 y el mensaje genérico", async () => {
    // Arrange
    findFirst.mockResolvedValue(usuarioDeBase());

    // Act
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, contrasenia: "Incorrecta1" });

    // Assert
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: MENSAJE_CREDENCIALES });
  });

  it("con email inexistente responde el MISMO 401 y el mismo mensaje", async () => {
    findFirst.mockResolvedValue(null);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nadie@ees7.edu.ar", contrasenia: "Incorrecta1" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: MENSAJE_CREDENCIALES });
  });

  it("con credenciales correctas responde 200 con token y sin exponer la contraseña", async () => {
    findFirst.mockResolvedValue(usuarioDeBase());

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, contrasenia: CONTRASENIA_CORRECTA });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ email: EMAIL, roles: ["Administrador"], permisos: ["p1", "p2"] });
    expect(res.body.usuario).not.toHaveProperty("contrasenia");
  });

  it("con usuario inactivo (y contraseña correcta) responde 401 'El usuario está inactivo'", async () => {
    findFirst.mockResolvedValue(usuarioDeBase({ activo: false }));

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, contrasenia: CONTRASENIA_CORRECTA });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "El usuario está inactivo" });
  });

  it("con usuario inactivo y contraseña incorrecta NO revela que está inactivo", async () => {
    findFirst.mockResolvedValue(usuarioDeBase({ activo: false }));

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: EMAIL, contrasenia: "Incorrecta1" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: MENSAJE_CREDENCIALES });
  });

  it("con body inválido responde 400 sin consultar la base", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "no-es-email" });

    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Datos inválidos");
    expect(findFirst).not.toHaveBeenCalled();
  });
});
