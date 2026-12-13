import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import * as recuperacion from "../services/recuperacion.service";
import { firmarToken, usuarioDeRol } from "../test/helpers";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());
vi.mock("../services/recuperacion.service");

const solicitar = vi.mocked(recuperacion.solicitarRecuperacion);
const pedir = (email: string) => request(app).post("/api/auth/forgot-password").send({ email });

beforeEach(() => {
  solicitar.mockReset().mockResolvedValue();
});

describe("POST /api/auth/forgot-password", () => {
  it("responde igual aunque el procesamiento falle, normaliza el email y después limita por IP", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    solicitar.mockRejectedValueOnce(new Error("sin base"));

    const primero = await pedir("ADiaz@EES7.edu.ar");
    const segundo = await pedir("nadie@ejemplo.com");

    expect(primero.status).toBe(200);
    expect(segundo.body).toEqual(primero.body);
    expect(solicitar).toHaveBeenCalledWith("adiaz@ees7.edu.ar");

    for (let i = 0; i < 3; i++) expect((await pedir("a@b.com")).status).toBe(200);
    const bloqueado = await pedir("a@b.com");
    expect(bloqueado.status).toBe(429);
    expect(Number(bloqueado.headers["retry-after"])).toBeGreaterThan(0);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("exige la política de contraseña", async () => {
    const res = await request(app).post("/api/auth/reset-password").send({ token: "abc", newPassword: "corta" });

    expect(res.status).toBe(400);
    expect(recuperacion.restablecerContrasenia).not.toHaveBeenCalled();
  });
});

describe("sesiones anteriores a un restablecimiento", () => {
  const yo = (cambio: Date | null) => {
    vi.mocked(prisma.usuario.findUnique).mockResolvedValue(
      usuarioDeRol("Administrador", { contraseniaCambiadaEn: cambio }) as never,
    );
    return request(app).get("/api/auth/yo").set("authorization", `Bearer ${firmarToken(1)}`);
  };

  it("se rechazan", async () => {
    expect((await yo(new Date(Date.now() + 60_000))).status).toBe(401);
  });

  it("las posteriores siguen valiendo", async () => {
    expect((await yo(new Date(Date.now() - 60_000))).status).toBe(200);
    expect((await yo(null)).status).toBe(200);
  });
});
