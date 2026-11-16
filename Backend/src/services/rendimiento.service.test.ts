import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import {
  asistenciaDe,
  estadoPorNotaFinal,
  evaluarNotaFinal,
  porcentajeAsistencia,
  recalcularRegularidad,
  sumarInasistencias,
  type InscripcionConRendimiento,
} from "./rendimiento.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const findUnique = vi.mocked(prisma.inscripcion.findUnique);
const update = vi.mocked(prisma.inscripcion.update);

function inscripcion(extra: Partial<InscripcionConRendimiento> = {}): InscripcionConRendimiento {
  return {
    tipo: "Normal",
    estado: "Regular",
    cursada: { cantidadClases: 40 },
    cargasNumericas: [{ calificacion: 8, inasistencias: 2 }],
    cargasValorativas: [],
    cargasIntensificacion: [],
    ...extra,
  };
}

beforeEach(() => {
  findUnique.mockReset();
  update.mockReset().mockResolvedValue({} as never);
});

describe("asistencia", () => {
  it("suma las inasistencias de todos los períodos y calcula el %", () => {
    expect(sumarInasistencias([{ inasistencias: 2 }, { inasistencias: null }], [{ inasistencias: 3 }])).toBe(5);
    expect(porcentajeAsistencia(40, 10)).toBe(75);
    expect(porcentajeAsistencia(40, 50)).toBe(0);
    expect(porcentajeAsistencia(0, 0)).toBeNull();
  });

  it("asistenciaDe usa las cargas numéricas y valorativas de la inscripción", () => {
    const i = inscripcion({
      cargasNumericas: [{ calificacion: 8, inasistencias: 4 }],
      cargasValorativas: [{ calificacion: "TEA", inasistencias: 6 }],
    });
    expect(asistenciaDe(i)).toBe(75);
  });
});

describe("estadoPorNotaFinal", () => {
  it("aprueba con 7 (4 si Intensifica)", () => {
    expect(estadoPorNotaFinal("Normal", 7)).toBe("Aprobada");
    expect(estadoPorNotaFinal("Normal", 6)).toBe("Desaprobado");
    expect(estadoPorNotaFinal("Intensifica", 4)).toBe("Aprobada");
    expect(estadoPorNotaFinal("Intensifica", 3)).toBe("Desaprobado");
  });
});

describe("evaluarNotaFinal", () => {
  it("habilita con asistencia suficiente y notas aprobadas", () => {
    expect(evaluarNotaFinal(inscripcion())).toEqual({ habilitada: true });
  });

  it.each([
    ["un oyente", inscripcion({ tipo: "Oyente" }), "oyentes"],
    ["una inscripción Libre", inscripcion({ estado: "Libre" }), "Libre"],
    ["sin cargas", inscripcion({ cargasNumericas: [] }), "No tiene calificaciones"],
    [
      "menos de 75% de asistencia",
      inscripcion({ cargasNumericas: [{ calificacion: 8, inasistencias: 20 }] }),
      "asistencia",
    ],
    [
      "una valorativa en TED",
      inscripcion({ cargasNumericas: [], cargasValorativas: [{ calificacion: "TED", inasistencias: 0 }] }),
      "TED",
    ],
    ["una numérica menor a 7", inscripcion({ cargasNumericas: [{ calificacion: 6, inasistencias: 0 }] }), "menor a 7"],
  ])("rechaza %s con el motivo concreto", (_nombre, dato, motivo) => {
    const r = evaluarNotaFinal(dato);
    expect(r.habilitada).toBe(false);
    expect(r.motivo).toContain(motivo);
  });

  it("en una intensificación exige cargas de intensificación ≥ 4 y no mira las numéricas", () => {
    const base = inscripcion({ tipo: "Intensifica", cargasNumericas: [{ calificacion: 2, inasistencias: 0 }] });
    expect(evaluarNotaFinal(base).habilitada).toBe(false);
    expect(evaluarNotaFinal({ ...base, cargasIntensificacion: [{ calificacionFinal: 3 }] }).habilitada).toBe(false);
    expect(evaluarNotaFinal({ ...base, cargasIntensificacion: [{ calificacionFinal: 4 }] }).habilitada).toBe(true);
  });
});

describe("recalcularRegularidad", () => {
  it("pasa a Libre una inscripción Regular que baja del 75%", async () => {
    findUnique.mockResolvedValue({ id: 1, ...inscripcion({ cargasNumericas: [{ calificacion: 8, inasistencias: 20 }] }) } as never);

    expect(await recalcularRegularidad(1)).toBe("Libre");
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: { estado: "Libre" } });
  });

  it("vuelve a Regular una Libre que recupera el 75%", async () => {
    findUnique.mockResolvedValue({ id: 1, ...inscripcion({ estado: "Libre" }) } as never);

    expect(await recalcularRegularidad(1)).toBe("Regular");
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: { estado: "Regular" } });
  });

  it("no toca oyentes, estados finales ni cursadas sin clases", async () => {
    for (const dato of [
      inscripcion({ tipo: "Oyente", cargasNumericas: [{ calificacion: null, inasistencias: 40 }] }),
      inscripcion({ estado: "Aprobada", cargasNumericas: [{ calificacion: 8, inasistencias: 40 }] }),
      inscripcion({ estado: "Discontinuo", cargasNumericas: [{ calificacion: 8, inasistencias: 40 }] }),
      inscripcion({ cursada: { cantidadClases: 0 }, cargasNumericas: [{ calificacion: 8, inasistencias: 5 }] }),
    ]) {
      findUnique.mockResolvedValue({ id: 1, ...dato } as never);
      await recalcularRegularidad(1);
    }
    expect(update).not.toHaveBeenCalled();
  });

  it("no actualiza si el estado ya es el correcto", async () => {
    findUnique.mockResolvedValue({ id: 1, ...inscripcion() } as never);
    expect(await recalcularRegularidad(1)).toBe("Regular");
    expect(update).not.toHaveBeenCalled();
  });
});
