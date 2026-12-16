import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { certificado } from "./reportes.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

function mockEstudiante({ estado = "Regular", activo = true, nivel = null as number | null } = {}) {
  vi.mocked(prisma.estudiante.findUnique).mockResolvedValue({ dni: 45000001, activo, estado } as never);
  vi.mocked(prisma.cicloLectivo.findFirst).mockResolvedValue({ id: 1 } as never);
  vi.mocked(prisma.matricula.findFirst).mockResolvedValue(
    (nivel === null ? null : { curso: { id: 1, nivel, nombre: "A" } }) as never,
  );
  vi.mocked(prisma.inscripcion.findMany).mockResolvedValue([]);
  vi.mocked(prisma.inscripcion.count).mockResolvedValue(0);
}

beforeEach(() => vi.clearAllMocks());

describe("certificado: analítico en trámite", () => {
  it.each([
    ["matriculado en 6° año", { nivel: 6 }, true],
    ["egresado sin matrícula", { estado: "Egresado" }, true],
    ["matriculado en 5° año", { nivel: 5 }, false],
    ["sin matrícula en el ciclo actual", {}, false],
    ["dado de baja en 6° año", { nivel: 6, activo: false }, false],
  ])("%s", async (_caso, datos, esperado) => {
    mockEstudiante(datos);
    expect((await certificado(45000001)).puedeAnalitico).toBe(esperado);
  });
});
