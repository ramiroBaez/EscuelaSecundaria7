import { beforeEach, describe, expect, it, vi } from "vitest";
import { ALCANCE_TOTAL } from "../../services/alcance.service";
import * as estudianteService from "../../services/estudiante.service";
import * as listados from "../../services/listadosExport.service";
import { usuarioAutenticado } from "../../test/helpers";
import { fechaExcel, neutralizarFormula } from "./celdas";
import { exportarEstudiantes } from "./exportadores/estudiantes";
import { exportarInscriptosCursada } from "./exportadores/inscriptosCursada";
import { armarLibro, MAXIMO_DE_FILAS } from "./libro";

vi.mock("../../config/prisma", async () => (await import("../../test/helpers")).crearModuloPrismaFalso());

const contexto = (rol: string) => ({
  usuario: usuarioAutenticado(rol),
  alcance: ALCANCE_TOTAL,
  fecha: new Date("2026-03-11T01:00:00Z"),
});

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("celdas", () => {
  it.each(["=CMD|'/c calc'!A1", "+1+1", "-2", "@SUM(A1)", "\t=1", "\r=1"])("neutraliza %j", (texto) => {
    expect(neutralizarFormula(texto)).toBe(`'${texto}`);
  });

  it("no toca textos comunes ni teléfonos internacionales", () => {
    expect(neutralizarFormula("Ramos, Luz")).toBe("Ramos, Luz");
    expect(neutralizarFormula("+54 (249) 444-0000")).toBe("+54 (249) 444-0000");
  });

  it("no corre las fechas un día", () => {
    expect(fechaExcel("2026-03-10")?.toISOString()).toBe("2026-03-10T00:00:00.000Z");
    expect(fechaExcel("")).toBeNull();
  });
});

describe("armarLibro", () => {
  it("fecha el nombre del archivo con el día de Argentina y corta las planillas enormes", () => {
    expect(armarLibro(contexto("Directivo"), ["Métricas 2026/2027"], []).nombreArchivo).toBe(
      "Métricas-20262027-2026-03-10.xlsx",
    );
    const filas = Array.from({ length: MAXIMO_DE_FILAS + 1 }, () => [1]);
    expect(() =>
      armarLibro(contexto("Directivo"), ["x"], [{ nombre: "x", titulo: "x", contexto: [], columnas: [], filas }]),
    ).toThrow("supera");
  });
});

const estudiante = (apellido: string, extra: object = {}) => ({
  apellido,
  nombre: "Ana",
  dni: 1234,
  cuil: "20-00001234-5",
  telefono: "0249444",
  activo: true,
  estado: "Regular",
  domicilio: { calle: "Mitre", numero: 10 },
  contactosEmergencia: [],
  ...extra,
});

describe("exportarEstudiantes", () => {
  it("aplica todos los filtros y deja los identificadores como texto", async () => {
    const getAll = vi.spyOn(estudianteService, "getAll").mockResolvedValue([
      estudiante("Zárate"),
      estudiante("Zarate Libre", { estado: "Libre" }),
      estudiante("Zarate Baja", { activo: false }),
      estudiante("Pérez"),
    ] as never);

    const libro = await exportarEstudiantes({ q: "zara", estado: "Regular", activo: "activo" }, contexto("Directivo"));

    const [hoja] = libro.hojas;
    expect(hoja.filas.map((f) => f[0])).toEqual(["Zárate"]);
    expect(hoja.filas[0].slice(2, 4)).toEqual(["1234", "20-00001234-5"]);
    expect(getAll).toHaveBeenCalledWith(ALCANCE_TOTAL, true);
  });

  it("sin permiso de contactos no los incluye", async () => {
    vi.spyOn(estudianteService, "getAll").mockResolvedValue([] as never);

    const libro = await exportarEstudiantes({}, contexto("Docente"));

    expect(libro.hojas[0].columnas.map((c) => c.titulo)).not.toContain("Contactos de emergencia");
  });
});

describe("exportarInscriptosCursada", () => {
  const datos = {
    cursada: {
      cantidadClases: 20,
      curso: { nivel: 1, nombre: "A" },
      materia: { nombre: "Historia" },
      cicloLectivo: { fechaIni: "2026-03-01", fechaFin: "2026-12-15" },
    },
    periodos: [{ id: 1, tipo: "Numerica", descripcion: "1° Trimestre" }],
    inscripciones: [
      {
        estudiante: { apellido: "Ramos", nombre: "Luz", dni: 5 },
        tipo: "Cursa",
        estado: "Regular",
        notaFinal: null,
        cargasNumericas: [{ periodoCargaId: 1, calificacion: 8, inasistencias: 3 }],
        cargasValorativas: [],
        cargasIntensificacion: [],
      },
    ],
  };

  it("muestra las notas solo a quien puede verlas", async () => {
    vi.spyOn(listados, "inscriptosDeCursada").mockResolvedValue(datos as never);
    const hoja = async (rol: string) =>
      (await exportarInscriptosCursada({ cursadaId: 1 }, contexto(rol))).hojas[0];

    expect((await hoja("Docente")).filas[0]).toEqual(["Ramos", "Luz", "5", "Cursa", "Regular", 0.85, 8, 3, null]);
    expect((await hoja("Directivo")).columnas.map((c) => c.titulo)).not.toContain("1° Trimestre");
  });
});
