// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { descifrar } from "../utils/cifrado";
import { hashDeToken, restablecerContrasenia, solicitarRecuperacion } from "./recuperacion.service";

const EMAIL = "lfernandez@ees7.edu.ar";
const ORIGINAL = "lfernandez2026";

let usuarioId = 0;
let hashOriginal = "";

const correos = () => prisma.mailJob.findMany({ where: { to: EMAIL }, orderBy: { id: "asc" } });

/** El token solo existe dentro del correo encolado, que está cifrado. */
async function tokenDelUltimoCorreo() {
  const ultimo = (await correos()).at(-1)!;
  return /#token=([0-9a-f]{64})/.exec(descifrar(ultimo.text!))![1];
}

async function limpiar() {
  await prisma.mailJob.deleteMany({ where: { to: EMAIL } });
  await prisma.passwordResetToken.deleteMany({ where: { usuarioId } });
}

const login = (contrasenia: string) =>
  request(app).post("/api/auth/login").send({ email: EMAIL, contrasenia });

describe("Recuperación de contraseña de punta a punta", () => {
  beforeAll(async () => {
    const usuario = await prisma.usuario.findFirstOrThrow({
      where: { personal: { email: EMAIL } },
      omit: { contrasenia: false },
    });
    usuarioId = usuario.id;
    hashOriginal = usuario.contrasenia;
  });
  beforeEach(limpiar);
  afterAll(async () => {
    await limpiar();
    await prisma.usuario.update({
      where: { id: usuarioId },
      data: { contrasenia: hashOriginal, contraseniaCambiadaEn: null },
    });
    await prisma.$disconnect();
  });

  it("solicita, guarda solo el hash, restablece y cierra las sesiones anteriores", async () => {
    const sesionVieja = (await login(ORIGINAL)).body.token as string;
    // `iat` tiene precisión de segundos: la sesión tiene que ser de un segundo anterior al cambio.
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const res = await request(app).post("/api/auth/forgot-password").send({ email: EMAIL });
    expect(res.status).toBe(200);
    await vi.waitFor(async () => expect(await correos()).toHaveLength(1));

    const token = await tokenDelUltimoCorreo();
    const [correo] = await correos();
    const registro = await prisma.passwordResetToken.findFirstOrThrow({ where: { usuarioId } });
    expect(registro.tokenHash).toBe(hashDeToken(token));
    expect(JSON.stringify([correo, registro])).not.toContain(token);
    expect(correo).toMatchObject({ priority: 10, sensitive: true, expiresAt: registro.expiresAt });

    const reset = () =>
      request(app).post("/api/auth/reset-password").send({ token, newPassword: "NuevaClave2026" });
    expect((await reset()).status).toBe(200);
    expect((await login("NuevaClave2026")).status).toBe(200);
    expect((await login(ORIGINAL)).status).toBe(401);
    const yo = await request(app).get("/api/auth/yo").set("authorization", `Bearer ${sesionVieja}`);
    expect(yo.status).toBe(401);

    const repetido = await reset();
    expect(repetido.status).toBe(400);
  });

  it("un pedido nuevo invalida el enlace anterior", async () => {
    await solicitarRecuperacion(EMAIL);
    const primero = await tokenDelUltimoCorreo();
    await solicitarRecuperacion(EMAIL);

    await expect(restablecerContrasenia(primero, "OtraClave2026")).rejects.toThrow("no es válido");
    await expect(restablecerContrasenia(await tokenDelUltimoCorreo(), "OtraClave2026")).resolves.toBeUndefined();
  });

  it("rechaza un token vencido y uno inexistente", async () => {
    await solicitarRecuperacion(EMAIL);
    const token = await tokenDelUltimoCorreo();
    await prisma.passwordResetToken.updateMany({ where: { usuarioId }, data: { expiresAt: new Date() } });

    await expect(restablecerContrasenia(token, "OtraClave2026")).rejects.toThrow("venció");
    await expect(restablecerContrasenia("0".repeat(64), "OtraClave2026")).rejects.toThrow("no es válido");
  });

  it("no manda más de 3 correos por hora a la misma cuenta", async () => {
    for (let i = 0; i < 5; i++) await solicitarRecuperacion(EMAIL);

    expect(await correos()).toHaveLength(3);
  });

  it("no encola nada para una cuenta inexistente o dada de baja", async () => {
    await solicitarRecuperacion("nadie@ees7.edu.ar");
    await prisma.usuario.update({ where: { id: usuarioId }, data: { activo: false } });
    await solicitarRecuperacion(EMAIL);
    await prisma.usuario.update({ where: { id: usuarioId }, data: { activo: true } });

    expect(await prisma.mailJob.count({ where: { to: { in: [EMAIL, "nadie@ees7.edu.ar"] } } })).toBe(0);
  });
});
