// ⚠️ REQUIERE BASE DE DATOS: `docker compose up -d db` + `npx prisma db seed`.
// Se corre con `npm run test:db`. NO forma parte de `npm test`.
import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";

// Usuarios del seed (contraseña = parte local del email + "2026").
async function tokenDe(email: string) {
  const contrasenia = `${email.split("@")[0]}2026`;
  const res = await request(app).post("/api/auth/login").send({ email, contrasenia });
  return `Bearer ${res.body.token as string}`;
}

afterAll(async () => {
  await prisma.$disconnect();
});

describe("El hash de la contraseña nunca sale en una respuesta (con DB)", () => {
  // Antes, `include: { usuario: true }` en personal y `usuarios: true` en roles lo devolvían.
  it.each(["/api/personal", "/api/personal/1", "/api/roles/1", "/api/usuarios", "/api/usuarios/1", "/api/auth/yo/perfil"])(
    "GET %s no incluye contrasenia",
    async (ruta) => {
      const autorizacion = await tokenDe("adiaz@ees7.edu.ar");

      const res = await request(app).get(ruta).set("Authorization", autorizacion);

      expect(res.status).toBe(200);
      expect(JSON.stringify(res.body)).not.toContain("contrasenia");
    },
  );

  it("el login sigue funcionando (es el único que lee el hash)", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "adiaz@ees7.edu.ar", contrasenia: "adiaz2026" });

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain("contrasenia");
  });
});

describe("Alcance y datos sensibles (con DB)", () => {
  it("el Docente no recibe contactos de emergencia en /estudiantes (no tiene permiso de verlos)", async () => {
    const autorizacion = await tokenDe("lfernandez@ees7.edu.ar");

    const res = await request(app).get("/api/estudiantes").set("Authorization", autorizacion);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    for (const estudiante of res.body as { contactosEmergencia: unknown[] }[]) {
      expect(estudiante.contactosEmergencia).toEqual([]);
    }
  });

  it("el Docente no puede cargar la cantidad de clases de una cursada que no dicta (404)", async () => {
    const autorizacion = await tokenDe("lfernandez@ees7.edu.ar");

    // La cursada 13 es de 5.° A: lfernandez no tiene bloques ahí.
    const res = await request(app)
      .patch("/api/cursadas/13/cantidad-clases")
      .set("Authorization", autorizacion)
      .send({ cantidadClases: 10 });

    expect(res.status).toBe(404);
  });

  it("una inscripción duplicada responde 409 con los campos de la restricción", async () => {
    const autorizacion = await tokenDe("adiaz@ees7.edu.ar");

    // Carolina Ramos (43935217) ya está inscripta en la cursada 1 en el seed.
    const res = await request(app).post("/api/inscripciones").set("Authorization", autorizacion).send({
      estudianteDni: 43935217,
      cursadaId: 1,
      tipo: "Normal",
      estado: "Regular",
      fecha: "2026-03-10",
    });

    expect(res.status).toBe(409);
    expect(res.body.mensaje).toContain("estudianteDni");
  });

  it("los reportes responden con datos para la conducción y 403 para el Docente", async () => {
    const directivo = await tokenDe("squiroga@ees7.edu.ar");
    const docente = await tokenDe("lfernandez@ees7.edu.ar");

    const metricas = await request(app).get("/api/reportes/metricas").set("Authorization", directivo);
    expect(metricas.status).toBe(200);
    expect(metricas.body.totalMatriculados).toBeGreaterThan(0);

    const totalizadora = await request(app).get("/api/reportes/totalizadora/1").set("Authorization", directivo);
    expect(totalizadora.status).toBe(200);
    expect(totalizadora.body.estudiantes.length).toBeGreaterThan(0);

    const prohibido = await request(app).get("/api/reportes/metricas").set("Authorization", docente);
    expect(prohibido.status).toBe(403);
  });
});
