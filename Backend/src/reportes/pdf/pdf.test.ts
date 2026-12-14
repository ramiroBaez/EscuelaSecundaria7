import { describe, expect, it, vi } from "vitest";
import { boletinPdf, type DatosBoletin } from "./boletin.pdf";
import { certificadoPdf, type DatosCertificado } from "./certificado.pdf";
import { fechaLocalISO } from "./comun";

vi.mock("../../config/prisma", async () => (await import("../../test/helpers")).crearModuloPrismaFalso());

const FECHA = new Date("2026-03-10T15:00:00Z");
const estudiante = { nombre: "Carolina", apellido: "Ramos", dni: 43935217, libro: 1, folio: 2, estado: "Regular" };

const boletin = {
  estudiante,
  cicloLectivo: { fechaIni: "2026-03-01", fechaFin: "2026-12-15" },
  curso: { nivel: 3, nombre: "A" },
  periodos: [{ id: 1, descripcion: "1er Trimestre" }],
  materias: [
    { materia: "Matemática", notas: { 1: { calificacion: 8 } }, notaFinal: null, estado: "Regular", inasistencias: 1, intensificacion: false },
  ],
  asistencia: { faltasCompletas: 1, mediasFaltas: 0, justificadas: 0 },
} as unknown as DatosBoletin;

const certificado = {
  estudiante,
  curso: { nivel: 3, nombre: "A" },
  cicloActual: { fechaIni: "2026-03-01", fechaFin: "2026-12-15" },
  materiasAprobadas: [{ materia: "Historia", nivel: 2, cicloLectivo: "2025", notaFinal: 9 }],
  materiasPendientes: 1,
  adeudaMaterias: false,
} as unknown as DatosCertificado;

describe("PDF de reportes", () => {
  it.each([
    ["boletín", () => boletinPdf(boletin, FECHA)],
    ["certificado regular", () => certificadoPdf("regular", certificado, FECHA)],
    ["analítico", () => certificadoPdf("analitico", certificado, FECHA)],
  ])("genera el %s y es idéntico en cada reintento", async (_nombre, generar) => {
    const primero = await generar();

    expect(primero.subarray(0, 5).toString()).toBe("%PDF-");
    expect((await generar()).equals(primero)).toBe(true);
  });

  it("fecha los documentos con el día de Argentina, no el de UTC", () => {
    expect(fechaLocalISO(new Date("2026-03-11T01:00:00Z"))).toBe("2026-03-10");
  });
});
