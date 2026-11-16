import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import {
  calcularEstado,
  cicloCerrado,
  contarFaltas,
  materiasAdeudadas,
  recalcularEstado,
  recalcularEstadoDeTodos,
} from "./estadoEstudiante.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const m = (modelo: string, metodo: string) =>
  (prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>)[modelo][metodo];

const ciclo2025 = { id: 1, fechaIni: "2025-03-01", fechaFin: "2025-12-18", actual: false };
const ciclo2026 = { id: 2, fechaIni: "2026-03-01", fechaFin: "2026-12-18", actual: true };
const ciclos = [ciclo2025, ciclo2026];
const HOY = "2026-06-01";

const base = { estadoActual: "Regular" as const, ciclos, asistencias: [], hoy: HOY };
const matricula = (cicloLectivoId: number, nivel: number) => ({ cicloLectivoId, curso: { nivel } });

describe("faltas institucionales", () => {
  it("falta = 1, media falta = 0,5 y las justificadas no cuentan; solo del ciclo", () => {
    const asistencias = [
      { fecha: "2026-04-01", tipo: "FaltaCompleta", justificada: false },
      { fecha: "2026-04-02", tipo: "MediaFalta", justificada: false },
      { fecha: "2026-04-03", tipo: "FaltaCompleta", justificada: true },
      { fecha: "2026-04-04", tipo: "AsistenciaCompleta", justificada: false },
      { fecha: "2025-04-01", tipo: "FaltaCompleta", justificada: false },
    ];
    expect(contarFaltas(asistencias, ciclo2026)).toBe(1.5);
  });
});

describe("cicloCerrado", () => {
  it("cierra por fecha o cuando hay otro ciclo actual posterior", () => {
    expect(cicloCerrado(ciclo2025, ciclos, HOY)).toBe(true);
    expect(cicloCerrado(ciclo2026, ciclos, HOY)).toBe(false);
    expect(cicloCerrado(ciclo2026, ciclos, "2027-01-10")).toBe(true);
    expect(cicloCerrado({ ...ciclo2025, fechaFin: "2099-01-01" }, ciclos, HOY)).toBe(true);
  });
});

describe("calcularEstado", () => {
  it("Libre con más de 28 faltas en el ciclo actual, y vuelve solo a Regular", () => {
    const faltas = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ fecha: `2026-04-${String(i + 1).padStart(2, "0")}`, tipo: "FaltaCompleta", justificada: false }));
    const matriculas = [matricula(2, 3)];

    expect(calcularEstado({ ...base, matriculas, asistencias: faltas(28) })).toBe("Regular");
    expect(calcularEstado({ ...base, matriculas, asistencias: faltas(29) })).toBe("Libre");
    expect(calcularEstado({ ...base, estadoActual: "Libre", matriculas, asistencias: faltas(10) })).toBe("Regular");
  });

  it("Egresado al cerrarse el ciclo en que estuvo matriculado en 6° año, y no vuelve atrás", () => {
    expect(calcularEstado({ ...base, matriculas: [matricula(1, 6)] })).toBe("Egresado");
    // En el ciclo en curso todavía no egresó.
    expect(calcularEstado({ ...base, matriculas: [matricula(2, 6)] })).toBe("Regular");
    expect(calcularEstado({ ...base, estadoActual: "Egresado", matriculas: [] })).toBe("Egresado");
  });

  it("Desertor: matriculado el ciclo anterior, sin matrícula en el actual; vuelve a Regular si se lo matricula", () => {
    expect(calcularEstado({ ...base, matriculas: [matricula(1, 3)] })).toBe("Desertor");
    expect(calcularEstado({ ...base, estadoActual: "Desertor", matriculas: [matricula(1, 3), matricula(2, 3)] })).toBe("Regular");
    // Sin historia previa no es desertor.
    expect(calcularEstado({ ...base, matriculas: [] })).toBe("Regular");
  });

  it("prioridad: Egresado > Desertor > Libre", () => {
    const faltas = Array.from({ length: 40 }, (_, i) => ({ fecha: `2026-04-${String((i % 28) + 1).padStart(2, "0")}`, tipo: "FaltaCompleta", justificada: false }));
    expect(calcularEstado({ ...base, matriculas: [matricula(1, 6)], asistencias: faltas })).toBe("Egresado");
    expect(calcularEstado({ ...base, matriculas: [matricula(1, 2)], asistencias: faltas })).toBe("Desertor");
  });
});

describe("recalcularEstado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m("cicloLectivo", "findMany").mockResolvedValue(ciclos);
    m("asistenciaInstitucional", "findMany").mockResolvedValue([]);
  });

  it("guarda el estado solo si cambió", async () => {
    m("estudiante", "findUnique").mockResolvedValue({ id: 7, estado: "Regular" });
    m("matricula", "findMany").mockResolvedValue([matricula(1, 3)]);
    expect(await recalcularEstado(45000001)).toBe("Desertor");
    expect(m("estudiante", "update")).toHaveBeenCalledWith({ where: { id: 7 }, data: { estado: "Desertor" } });

    m("estudiante", "update").mockClear();
    m("matricula", "findMany").mockResolvedValue([matricula(2, 3)]);
    m("estudiante", "findUnique").mockResolvedValue({ id: 7, estado: "Regular" });
    await recalcularEstado(45000001);
    expect(m("estudiante", "update")).not.toHaveBeenCalled();
  });

  it("recalcularEstadoDeTodos actualiza únicamente a los que cambian", async () => {
    m("estudiante", "findMany").mockResolvedValue([
      { id: 1, dni: 10, estado: "Regular" },
      { id: 2, dni: 20, estado: "Regular" },
    ]);
    m("matricula", "findMany").mockResolvedValue([
      { estudianteDni: 10, cicloLectivoId: 1, curso: { nivel: 6 } },
      { estudianteDni: 20, cicloLectivoId: 2, curso: { nivel: 2 } },
    ]);
    expect(await recalcularEstadoDeTodos()).toBe(1);
    expect(m("estudiante", "update")).toHaveBeenCalledWith({ where: { id: 1 }, data: { estado: "Egresado" } });
  });
});

describe("materiasAdeudadas", () => {
  it("devuelve las materias con inscripción desaprobada, libre o discontinua y sin aprobar", async () => {
    m("inscripcion", "findMany").mockResolvedValue([
      { estado: "Desaprobado", cursada: { materiaId: 1 } },
      { estado: "Aprobada", cursada: { materiaId: 1 } },
      { estado: "Libre", cursada: { materiaId: 2 } },
      { estado: "Discontinuo", cursada: { materiaId: 2 } },
      { estado: "Regular", cursada: { materiaId: 3 } },
    ]);
    expect(await materiasAdeudadas(10)).toEqual([2]);
  });
});

describe("cuándo se recalcula", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m("estudiante", "findUnique").mockResolvedValue({ id: 7, estado: "Regular" });
    m("cicloLectivo", "findMany").mockResolvedValue(ciclos);
    m("matricula", "findMany").mockResolvedValue([matricula(2, 3)]);
    m("asistenciaInstitucional", "findMany").mockResolvedValue([]);
  });

  it("al crear una asistencia institucional", async () => {
    const asistencia = await import("./asistenciaInstitucional.service");
    m("asistenciaInstitucional", "create").mockResolvedValue({ id: 1, estudianteDni: 45000001 });
    await asistencia.create({ estudianteDni: 45000001, fecha: "2026-04-01", tipo: "FaltaCompleta", justificada: false });
    expect(m("estudiante", "findUnique")).toHaveBeenCalledWith(expect.objectContaining({ where: { dni: 45000001 } }));
  });

  it("al crear una matrícula", async () => {
    const matriculas = await import("./matricula.service");
    m("matricula", "create").mockResolvedValue({ id: 1, estudianteDni: 45000002 });
    await matriculas.create({ estudianteDni: 45000002, cursoId: 1, cicloLectivoId: 2, fecha: "2026-03-01" });
    expect(m("estudiante", "findUnique")).toHaveBeenCalledWith(expect.objectContaining({ where: { dni: 45000002 } }));
  });

  it("al marcar un ciclo como actual recalcula a todos", async () => {
    const ciclosService = await import("./cicloLectivo.service");
    m("cicloLectivo", "create").mockResolvedValue({ id: 3 });
    m("estudiante", "findMany").mockResolvedValue([]);
    await ciclosService.create({ fechaIni: "2027-03-01", fechaFin: "2027-12-18", actual: true });
    expect(m("estudiante", "findMany")).toHaveBeenCalled();
  });
});
