// ⚠️ REQUIERE BASE DE DATOS: `docker compose up -d db` + `npx prisma db seed`.
// Se corre con `npm run test:db`. NO forma parte de `npm test`.
import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { PERMISOS_POR_ROL } from "../constants/roles";

const MENSAJE_CREDENCIALES = "Email o contraseña incorrectos";

// Usuarios del seed (contraseña = parte local del email + "2026").
const ADMIN = { email: "adiaz@ees7.edu.ar", contrasenia: "adiaz2026" };
const INACTIVO = { email: "fibanez@ees7.edu.ar", contrasenia: "fibanez2026" };

async function loginComoAdmin() {
  const res = await request(app).post("/api/auth/login").send(ADMIN);
  return `Bearer ${res.body.token as string}`;
}

// Cada test borra lo que crea.
const cursosCreados: number[] = [];

afterAll(async () => {
  if (cursosCreados.length > 0) {
    const autorizacion = await loginComoAdmin();
    for (const id of cursosCreados) {
      await request(app).delete(`/api/cursos/${id}`).set("Authorization", autorizacion);
    }
  }
  await prisma.$disconnect();
});

// Test diseñado en clase (Dado / Cuando / Entonces):
//   Dado    un usuario existente del seed (adiaz@ees7.edu.ar, Administrador),
//   Cuando  hace POST /api/auth/login con una contraseña incorrecta,
//   Entonces recibe 401 y { mensaje: "Email o contraseña incorrectos" }
//           (el mismo mensaje que para un email inexistente: no revela qué cuentas existen).
describe("POST /api/auth/login (con DB)", () => {
  it("con contraseña incorrecta responde 401 y el mensaje genérico", async () => {
    // Arrange: adiaz existe en el seed.
    // Act
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: ADMIN.email, contrasenia: "Incorrecta1" });

    // Assert
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: MENSAJE_CREDENCIALES });
  });

  it("con email inexistente responde el mismo 401 y el mismo mensaje", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nadie@ees7.edu.ar", contrasenia: "Incorrecta1" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: MENSAJE_CREDENCIALES });
  });

  it("con credenciales correctas responde 200, token y usuario sin contraseña", async () => {
    const res = await request(app).post("/api/auth/login").send(ADMIN);

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ email: ADMIN.email, roles: ["Administrador"] });
    expect(res.body.usuario).not.toHaveProperty("contrasenia");
  });

  it("el usuario inactivo del seed recibe 401 'El usuario está inactivo'", async () => {
    const res = await request(app).post("/api/auth/login").send(INACTIVO);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "El usuario está inactivo" });
  });
});

describe("GET /api/auth/yo (con DB)", () => {
  it("devuelve la identidad y todos los permisos del Administrador", async () => {
    const res = await request(app).get("/api/auth/yo").set("Authorization", await loginComoAdmin());

    expect(res.status).toBe(200);
    expect(res.body.email).toBe(ADMIN.email);
    // El seed carga todo el catálogo para el Administrador: lo que viene de la base
    // (roles → permisos) tiene que coincidir con la definición de constants/roles.
    expect(res.body.permisos).toHaveLength(PERMISOS_POR_ROL.Administrador.length);
    expect(res.body.permisos).toContain("p100");
  });
});

describe("Cursos como Administrador (con DB)", () => {
  it("GET /api/cursos responde 200 con un arreglo", async () => {
    const res = await request(app).get("/api/cursos").set("Authorization", await loginComoAdmin());

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("GET /api/cursos/999999 responde 404", async () => {
    const res = await request(app).get("/api/cursos/999999").set("Authorization", await loginComoAdmin());

    expect(res.status).toBe(404);
  });

  it("POST /api/cursos crea un curso y luego se puede leer por id", async () => {
    const autorizacion = await loginComoAdmin();

    const creado = await request(app)
      .post("/api/cursos")
      .set("Authorization", autorizacion)
      .send({ nivel: 1, nombre: "ZZ-TEST-C21", turno: "Tarde", activo: true });

    expect(creado.status).toBe(201);
    cursosCreados.push(creado.body.id);

    const leido = await request(app).get(`/api/cursos/${creado.body.id}`).set("Authorization", autorizacion);
    expect(leido.status).toBe(200);
    expect(leido.body.nombre).toBe("ZZ-TEST-C21");
  });
});
