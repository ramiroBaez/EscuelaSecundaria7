import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { firmarToken, usuarioDeRol } from "../test/helpers";
import {
  MATRIZ,
  ROLES_MATRIZ,
  type MetodoHttp,
} from "../test/matrizPermisos.datos";

// Integración SIN base de datos: se mockea el cliente de Prisma. Solo
// `usuario.findUnique` (authenticate) tiene un valor real; el resto responde [].
vi.mock("../config/prisma", async () =>
  (await import("../test/helpers")).crearModuloPrismaFalso(),
);

const findUnique = vi.mocked(prisma.usuario.findUnique);

const MENSAJE_403 = "No tenés permiso para realizar esta acción";

function comoRol(rol: string) {
  findUnique.mockResolvedValue(usuarioDeRol(rol) as never);
  return { Authorization: `Bearer ${firmarToken(1)}` };
}

function enviar(metodo: MetodoHttp, ruta: string, encabezados: Record<string, string>, body?: object) {
  const peticion = request(app)[metodo.toLowerCase() as "get"](ruta).set(encabezados);
  return body ? peticion.send(body) : peticion;
}

beforeEach(() => {
  findUnique.mockReset();
});

// ─── La matriz: una fila por endpoint × un test por rol ─────────────────────
//
// ❌ → 403 con el mensaje de falta de permiso.
// ✅ → la petición PASA authorize: nunca 401 ni 403. Para no tocar datos, se
//      manda un input inválido que corta en la validación con 400 (body `{}` en
//      POST/PUT, id "abc" en las rutas con :id). Los listados (GET sin :id)
//      no tienen validación: ahí solo se exige que no sea 401/403.
describe("Matriz de permisos", () => {
  const casos = MATRIZ.flatMap(([endpoint, permisos]) => {
    const [metodo, ruta] = endpoint.split(" ") as [MetodoHttp, string];
    return ROLES_MATRIZ.map((rol, i) => ({
      metodo,
      ruta,
      rol,
      permitido: [...permisos][i] === "✅",
    }));
  });

  describe.each(MATRIZ.map(([endpoint]) => endpoint))("%s", (endpoint) => {
    const [metodo, ruta] = endpoint.split(" ") as [MetodoHttp, string];
    const delEndpoint = casos.filter((c) => c.metodo === metodo && c.ruta === ruta);

    it.each(delEndpoint)("$rol: permitido=$permitido", async ({ rol, permitido }) => {
      const encabezados = comoRol(rol);
      const llevaBody = metodo === "POST" || metodo === "PUT";
      const url = ruta.replace(":id", permitido ? "abc" : "1");

      const res = await enviar(metodo, url, encabezados, llevaBody ? {} : undefined);

      if (!permitido) {
        expect(res.status).toBe(403);
        expect(res.body).toEqual({ mensaje: MENSAJE_403 });
        return;
      }

      expect(res.status).not.toBe(401);
      expect(res.status).not.toBe(403);
      if (llevaBody || ruta.includes(":id")) {
        expect(res.status).toBe(400);
      }
    });
  });
});

// ─── 401: sin identidad válida ───────────────────────────────────────────────
describe("Autenticación (401)", () => {
  it.each([
    ["POST", "/api/cursos"],
    ["DELETE", "/api/cursos/1"],
    ["GET", "/api/estudiantes"],
  ] as const)("sin token: %s %s → 401", async (metodo, ruta) => {
    const res = await enviar(metodo, ruta, {});

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "Falta el token de autenticación" });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("token firmado con otro secreto → 401", async () => {
    const jwt = (await import("jsonwebtoken")).default;
    const falso = jwt.sign({ usuarioId: 1 }, "otro-secreto-distinto-0123456789abcdef");

    const res = await enviar("GET", "/api/cursos", { Authorization: `Bearer ${falso}` });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "Token inválido o expirado" });
  });

  it("token adulterado (firma modificada) → 401", async () => {
    const token = firmarToken(1);
    const adulterado = token.slice(0, -2) + (token.endsWith("AA") ? "BB" : "AA");

    const res = await enviar("GET", "/api/cursos", { Authorization: `Bearer ${adulterado}` });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "Token inválido o expirado" });
  });

  it("token vencido → 401", async () => {
    const vencido = firmarToken(1, { expiresIn: "-1s" });

    const res = await enviar("GET", "/api/cursos", { Authorization: `Bearer ${vencido}` });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "Token inválido o expirado" });
  });

  it("usuario inexistente en la base → 401", async () => {
    findUnique.mockResolvedValue(null);

    const res = await enviar("GET", "/api/cursos", { Authorization: `Bearer ${firmarToken(1)}` });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "El usuario del token ya no existe" });
  });

  it("usuario inactivo → 401", async () => {
    findUnique.mockResolvedValue(usuarioDeRol("Administrador", { activo: false }) as never);

    const res = await enviar("GET", "/api/cursos", { Authorization: `Bearer ${firmarToken(1)}` });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ mensaje: "El usuario está inactivo" });
  });
});

// ─── authorize ANTES que validate ────────────────────────────────────────────
describe("Orden authorize → validate", () => {
  it("rol permitido con body inválido → 400 con el detalle de los campos", async () => {
    const res = await enviar("POST", "/api/cursos", comoRol("Administrador"), {});

    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Datos inválidos");
    expect(res.body.detalles).toEqual(
      expect.arrayContaining([expect.objectContaining({ campo: "nivel", mensaje: expect.any(String) })]),
    );
  });

  it("el mismo body inválido con rol NO permitido → 403, no 400", async () => {
    const res = await enviar("POST", "/api/cursos", comoRol("Docente"), {});

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ mensaje: MENSAJE_403 });
  });

  it("un id inválido con rol NO permitido → 403, no 400", async () => {
    const res = await enviar("DELETE", "/api/cursos/abc", comoRol("Preceptor"));

    expect(res.status).toBe(403);
  });
});

// ─── Rutas fuera de la matriz ────────────────────────────────────────────────
describe("Rutas públicas y rutas inexistentes", () => {
  it("GET /api es público → 200 con mensaje", async () => {
    const res = await request(app).get("/api");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ mensaje: "API de la Escuela de Educación Secundaria N°7" });
  });

  it("GET /api/no-existe con token válido → 404", async () => {
    const res = await enviar("GET", "/api/no-existe", comoRol("Administrador"));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ mensaje: "Recurso no encontrado" });
  });

  it("GET /api/no-existe sin token → 401, porque authenticate es global bajo /api", async () => {
    const res = await request(app).get("/api/no-existe");

    expect(res.status).toBe(401);
  });

  it("POST /api/auth/login con body inválido → 400 (validate corta antes de la base)", async () => {
    const res = await request(app).post("/api/auth/login").send({});

    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe("Datos inválidos");
  });
});
