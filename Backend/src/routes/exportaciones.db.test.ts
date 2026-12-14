// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
import ExcelJS from "exceljs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";

const MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const sesiones: Record<string, string> = {};

const login = async (correo: string, contrasenia: string) =>
  (await request(app).post("/api/auth/login").send({ email: correo, contrasenia })).body.token as string;

async function descargar(ruta: string, sesion = sesiones.admin) {
  const res = await request(app)
    .get(`/api/exportaciones/${ruta}`)
    .set("authorization", `Bearer ${sesion}`)
    .set("origin", "http://localhost:5173")
    .buffer(true)
    .parse((respuesta, listo) => {
      const partes: Buffer[] = [];
      respuesta.on("data", (parte: Buffer) => partes.push(parte));
      respuesta.on("end", () => listo(null, Buffer.concat(partes)));
    });
  const libro = new ExcelJS.Workbook();
  if (res.status === 200) await libro.xlsx.load(res.body);
  return { res, libro };
}

/** Los valores de una columna, desde el encabezado hasta la primera celda vacía. */
function columna(hoja: ExcelJS.Worksheet, titulo: string): unknown[] {
  let encabezado = 0;
  let numero = 0;
  hoja.eachRow((fila, n) => {
    fila.eachCell((celda, c) => {
      if (!encabezado && celda.value === titulo) [encabezado, numero] = [n, c];
    });
  });
  const valores: unknown[] = [];
  for (let n = encabezado + 1; hoja.getCell(n, numero).value !== null; n++) valores.push(hoja.getCell(n, numero).value);
  return valores;
}

describe("Exportaciones a Excel (con DB)", () => {
  beforeAll(async () => {
    sesiones.admin = await login("adiaz@ees7.edu.ar", "adiaz2026");
    sesiones.preceptor = await login("cgomez@ees7.edu.ar", "cgomez2026");
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("descarga todos los estudiantes, con cabeceras correctas y el DNI como texto", async () => {
    const { res, libro } = await descargar("estudiantes");
    const total = await prisma.estudiante.count();

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe(MIME);
    expect(res.headers["content-disposition"]).toMatch(/^attachment; filename=.*Estudiantes-\d{4}-\d{2}-\d{2}\.xlsx/);
    expect(res.headers["access-control-expose-headers"]).toBe("Content-Disposition");
    const dnis = columna(libro.getWorksheet("Estudiantes")!, "DNI");
    expect(dnis).toHaveLength(total);
    expect(dnis.every((dni) => typeof dni === "string")).toBe(true);
  });

  it("respeta el alcance por fila y los permisos", async () => {
    const todos = columna((await descargar("estudiantes")).libro.worksheets[0], "DNI");
    const suyos = columna((await descargar("estudiantes", sesiones.preceptor)).libro.worksheets[0], "DNI");

    expect(suyos.length).toBeLessThan(todos.length);
    expect((await descargar("boletin?dni=1", sesiones.preceptor)).res.status).toBe(403);
    expect((await request(app).get("/api/exportaciones/personal")).status).toBe(401);
    expect((await descargar("estudiantes?estado=Otro")).res.status).toBe(400);
    expect((await descargar("estudiantes?columna=x")).res.status).toBe(400);
    expect((await descargar("matriculados?cursoId=999999")).res.status).toBe(404);
  });

  it("genera las nueve planillas con datos del seed", async () => {
    const [matricula, cursada, mesa, cicloActual] = await Promise.all([
      prisma.matricula.findFirstOrThrow({ where: { cicloLectivo: { actual: true } } }),
      prisma.cursada.findFirstOrThrow({ where: { inscripciones: { some: {} } } }),
      prisma.mesasDeExamen.findFirstOrThrow(),
      prisma.cicloLectivo.findFirstOrThrow({ where: { actual: true } }),
    ]);
    const rutas = [
      `totalizadora?cursoId=${matricula.cursoId}`,
      `boletin?dni=${matricula.estudianteDni}`,
      `metricas?cicloLectivoId=${cicloActual.id}`,
      "estudiantes",
      "personal?estado=activo&docencia=docente",
      `matriculados?cursoId=${matricula.cursoId}`,
      `inscriptos-cursada?cursadaId=${cursada.id}`,
      `inscriptos-mesa?mesaId=${mesa.id}`,
      "intensificaciones",
    ];

    for (const ruta of rutas) {
      const { res, libro } = await descargar(ruta);
      expect([ruta, res.status]).toEqual([ruta, 200]);
      expect(libro.worksheets.length).toBe(ruta.startsWith("metricas") ? 3 : 1);
      if (process.env.CARPETA_XLSX) {
        await libro.xlsx.writeFile(`${process.env.CARPETA_XLSX}/${ruta.split("?")[0]}.xlsx`);
      }
    }
  });
});
