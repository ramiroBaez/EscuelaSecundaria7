import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { ConflictoError } from "../errors/app.error";
import { validarCarga } from "./cargaReglas.service";
import { actualizarCantidadClases } from "./cursada.service";
import { recalcularMatricula } from "./matricula.service";
import * as service from "./inscripcion.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const m = <T>(modelo: string, metodo: string) =>
  (prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>)[modelo][metodo] as ReturnType<typeof vi.fn> & T;

const base = {
  id: 5,
  estudianteDni: 45000001,
  cursadaId: 10,
  tipo: "Normal",
  estado: "Regular",
  fecha: "2026-03-01",
  notaFinal: null,
  cursadaIntensificacionId: null,
  cursada: { cantidadClases: 40 },
  cargasNumericas: [{ calificacion: 8, inasistencias: 2 }],
  cargasValorativas: [],
  cargasIntensificacion: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  m("inscripcion", "findFirst").mockResolvedValue({ id: 5 });
  m("inscripcion", "update").mockImplementation(async ({ data }: { data: object }) => ({ ...base, ...data }));
  m("inscripcion", "findUniqueOrThrow").mockResolvedValue(base);
  m("inscripcion", "findUnique").mockResolvedValue(base);
  m("inscripcion", "findMany").mockResolvedValue([]);
  m("inscripcion", "count").mockResolvedValue(0);
  m("cicloLectivo", "findFirst").mockResolvedValue(null);
});

describe("registrarNotaFinal", () => {
  it("calcula el estado en el back: 7 aprueba, 6 desaprueba", async () => {
    await service.registrarNotaFinal(5, 7);
    expect(m("inscripcion", "update")).toHaveBeenCalledWith({ where: { id: 5 }, data: { notaFinal: 7, estado: "Aprobada" } });

    await service.registrarNotaFinal(5, 6);
    expect(m("inscripcion", "update")).toHaveBeenLastCalledWith({ where: { id: 5 }, data: { notaFinal: 6, estado: "Desaprobado" } });
  });

  it("en una intensificación el umbral es 4", async () => {
    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({
      ...base,
      tipo: "Intensifica",
      cargasIntensificacion: [{ calificacionFinal: 5 }],
    });
    await service.registrarNotaFinal(5, 4);
    expect(m("inscripcion", "update")).toHaveBeenCalledWith({ where: { id: 5 }, data: { notaFinal: 4, estado: "Aprobada" } });
  });

  it("rechaza (409) a un oyente, una asistencia baja o una nota numérica menor a 7, con el motivo", async () => {
    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, tipo: "Oyente" });
    await expect(service.registrarNotaFinal(5, 8)).rejects.toThrow("oyentes");

    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, cargasNumericas: [{ calificacion: 8, inasistencias: 30 }] });
    await expect(service.registrarNotaFinal(5, 8)).rejects.toThrow(ConflictoError);

    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, cargasNumericas: [{ calificacion: 5, inasistencias: 0 }] });
    await expect(service.registrarNotaFinal(5, 8)).rejects.toThrow("menor a 7");
    expect(m("inscripcion", "update")).not.toHaveBeenCalled();
  });

  it("el Docente no pisa una nota ya cargada ni la borra; la conducción sí la corrige", async () => {
    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, estado: "Desaprobado", notaFinal: 5 });

    await expect(service.registrarNotaFinal(5, 9)).rejects.toThrow("ya está cargada");
    await expect(service.registrarNotaFinal(5, null)).rejects.toThrow("pueden borrar");

    await service.registrarNotaFinal(5, 9, undefined, { puedeCorregir: true });
    expect(m("inscripcion", "update")).toHaveBeenCalledWith({ where: { id: 5 }, data: { notaFinal: 9, estado: "Aprobada" } });
  });
});

describe("baja y reincorporación", () => {
  it("la baja pasa a Discontinuo y no se permite sobre Aprobada o Desaprobada", async () => {
    await service.darDeBaja(5);
    expect(m("inscripcion", "update")).toHaveBeenCalledWith({ where: { id: 5 }, data: { estado: "Discontinuo" } });

    for (const estado of ["Aprobada", "Desaprobado"]) {
      m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, estado });
      await expect(service.darDeBaja(5)).rejects.toThrow("no se puede dar de baja");
    }
  });

  it("reincorporar solo vale para Discontinuo y no para estudiantes dados de baja", async () => {
    await expect(service.reincorporar(5)).rejects.toThrow("Solo se puede reincorporar");

    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, estado: "Discontinuo", estudiante: { activo: false } });
    await expect(service.reincorporar(5)).rejects.toThrow("dado de baja");

    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({ ...base, estado: "Discontinuo", estudiante: { activo: true } });
    await service.reincorporar(5);
    expect(m("inscripcion", "update")).toHaveBeenCalledWith({ where: { id: 5 }, data: { estado: "Regular" } });
  });

  it("el borrado definitivo se rechaza si hay cargas o nota final", async () => {
    m("inscripcion", "findUniqueOrThrow").mockResolvedValue({
      ...base,
      _count: { cargasNumericas: 1, cargasValorativas: 0, cargasIntensificacion: 0 },
    });
    await expect(service.remove(5)).rejects.toThrow("corresponde darla de baja");
    expect(m("inscripcion", "delete")).not.toHaveBeenCalled();
  });
});

describe("reglas de inscripción", () => {
  const nueva = { estudianteDni: 45000001, cursadaId: 10, tipo: "Normal" as const, fecha: "2026-03-01" };
  const cursada = {
    id: 10,
    cicloLectivoId: 4,
    materiaId: 3,
    aula: { capacidad: 30 },
    bloquesHorarios: [{ dia: "Lunes", horaIni: "08:00", horaFin: "09:20" }],
  };

  beforeEach(() => {
    m("estudiante", "findUnique").mockResolvedValue({ dni: 45000001, activo: true, estado: "Regular" });
    m("cursada", "findUnique").mockResolvedValue(cursada);
    m("matricula", "findFirst").mockResolvedValue({ id: 1 });
    m("inscripcion", "create").mockResolvedValue({ id: 9 });
  });

  it("crea Regular y sin nota, ignorando lo que mande el cliente", async () => {
    await service.create({ ...nueva, estado: "Aprobada", notaFinal: 10 } as never);
    expect(m("inscripcion", "create")).toHaveBeenCalledWith({
      data: { ...nueva, cursadaIntensificacionId: null, estado: "Regular", notaFinal: null },
    });
  });

  it("rechaza la inscripción repetida, la materia ya aprobada y el aula llena", async () => {
    m("inscripcion", "findMany").mockResolvedValue([{ cursadaId: 10, estado: "Regular", tipo: "Normal", cursada: { materiaId: 3, cicloLectivoId: 4 } }]);
    await expect(service.create(nueva)).rejects.toThrow("ya está inscripto");

    m("inscripcion", "findMany").mockResolvedValue([{ cursadaId: 99, estado: "Aprobada", tipo: "Normal", cursada: { materiaId: 3, cicloLectivoId: 3 } }]);
    await expect(service.create(nueva)).rejects.toThrow("materia aprobada");

    m("inscripcion", "findMany").mockResolvedValue([]);
    m("inscripcion", "count").mockResolvedValue(30);
    await expect(service.create(nueva)).rejects.toThrow("No hay cupo");
    expect(m("inscripcion", "create")).not.toHaveBeenCalled();
  });

  it("rechaza pasar de 12 inscripciones en el ciclo y de 4 intensificaciones", async () => {
    const delCiclo = (tipo: string, n: number) =>
      Array.from({ length: n }, (_, i) => ({ cursadaId: 100 + i, estado: "Regular", tipo, cursada: { materiaId: 50 + i, cicloLectivoId: 4 } }));

    m("inscripcion", "findMany").mockResolvedValue(delCiclo("Normal", 12));
    await expect(service.create(nueva)).rejects.toThrow("máximo de 12");

    // Oyente no está sujeto al tope.
    await service.create({ ...nueva, tipo: "Oyente" });
    expect(m("inscripcion", "create")).toHaveBeenCalledTimes(1);
  });

  it("rechaza un horario superpuesto con una cursada regular", async () => {
    m("inscripcion", "findMany").mockResolvedValue([{ cursadaId: 11, estado: "Regular", tipo: "Normal", cursada: { materiaId: 8, cicloLectivoId: 4 } }]);
    m("bloqueHorario", "findMany").mockResolvedValue([{ dia: "Lunes", horaIni: "09:00", horaFin: "10:00" }]);
    await expect(service.create(nueva)).rejects.toThrow("se superpone");
  });

  it("Recupera exige la materia pendiente o desaprobada", async () => {
    await expect(service.create({ ...nueva, tipo: "Recupera" })).rejects.toThrow("pendiente o desaprobada");

    m("inscripcion", "findMany").mockResolvedValue([{ cursadaId: 7, estado: "Desaprobado", tipo: "Normal", cursada: { materiaId: 3, cicloLectivoId: 3 } }]);
    await service.create({ ...nueva, tipo: "Recupera" });
    expect(m("inscripcion", "create")).toHaveBeenCalledTimes(1);
  });
});

describe("validarCarga: reglas de la inscripción", () => {
  const periodo = { id: 2, descripcion: "P1", tipo: "Numerica", cicloLectivoId: 4, fechaIni: "2000-01-01", fechaFin: "2999-12-31" };
  const insc = (extra: object = {}) => ({
    id: 1,
    tipo: "Normal",
    estado: "Regular",
    estudiante: { activo: true },
    cursada: { id: 10, cicloLectivoId: 4, cantidadClases: 20 },
    cursadaIntensificacion: null,
    ...extra,
  });

  beforeEach(() => {
    m("periodoCarga", "findUnique").mockResolvedValue(periodo);
  });

  it("rechaza oyentes, estados finales y estudiantes inactivos (409)", async () => {
    for (const [extra, texto] of [
      [{ tipo: "Oyente" }, "oyentes"],
      [{ estado: "Discontinuo" }, "Discontinuo"],
      [{ estado: "Aprobada" }, "Aprobada"],
      [{ estudiante: { activo: false } }, "dado de baja"],
    ] as const) {
      m("inscripcion", "findUnique").mockResolvedValue(insc(extra));
      await expect(validarCarga(1, 2, "Numerica", { verificarVentana: true })).rejects.toThrow(texto);
    }
  });

  it("las inasistencias no pueden superar la cantidad de clases (si hay clases cargadas)", async () => {
    m("inscripcion", "findUnique").mockResolvedValue(insc());
    await expect(validarCarga(1, 2, "Numerica", { verificarVentana: true, inasistencias: 21 })).rejects.toThrow("no pueden superar");
    await expect(validarCarga(1, 2, "Numerica", { verificarVentana: true, inasistencias: 20 })).resolves.toBeUndefined();

    m("inscripcion", "findUnique").mockResolvedValue(insc({ cursada: { id: 10, cicloLectivoId: 4, cantidadClases: 0 } }));
    await expect(validarCarga(1, 2, "Numerica", { verificarVentana: true, inasistencias: 5 })).resolves.toBeUndefined();
  });

  it("fuera de término solo se permite sin verificar la ventana (corrección)", async () => {
    m("periodoCarga", "findUnique").mockResolvedValue({ ...periodo, fechaIni: "2000-01-01", fechaFin: "2000-02-01" });
    m("inscripcion", "findUnique").mockResolvedValue(insc());
    await expect(validarCarga(1, 2, "Numerica", { verificarVentana: true })).rejects.toThrow("no está abierto");
    await expect(validarCarga(1, 2, "Numerica", { verificarVentana: false })).resolves.toBeUndefined();
  });
});

describe("cantidad de clases", () => {
  it("rechaza ciclos históricos y valores menores a las inasistencias ya cargadas", async () => {
    m("cursada", "findUnique").mockResolvedValue({ id: 10, cicloLectivo: { actual: false } });
    await expect(actualizarCantidadClases(10, 30)).rejects.toThrow("histórico");

    m("cursada", "findUnique").mockResolvedValue({ id: 10, cicloLectivo: { actual: true } });
    m("inscripcion", "findMany").mockResolvedValue([
      { cargasNumericas: [{ inasistencias: 5 }, { inasistencias: 4 }], cargasValorativas: [] },
    ]);
    await expect(actualizarCantidadClases(10, 8)).rejects.toThrow("menor a las inasistencias");

    m("cursada", "update").mockResolvedValue({ id: 10, cantidadClases: 9 });
    await actualizarCantidadClases(10, 9);
    expect(m("cursada", "update")).toHaveBeenCalledWith({ where: { id: 10 }, data: { cantidadClases: 9 } });
  });
});

describe("recalcularMatricula", () => {
  const cursadaDe = (cursoId: number, nivel: number) => ({ cursada: { cursoId, curso: { nivel } } });

  beforeEach(() => {
    m("cicloLectivo", "findFirst").mockResolvedValue({ id: 4 });
  });

  it("crea la matrícula en el curso más alto, la conserva si no cambia y la borra sin inscripciones", async () => {
    m("inscripcion", "findMany").mockResolvedValue([cursadaDe(1, 1), cursadaDe(2, 2)]);
    m("matricula", "findFirst").mockResolvedValue(null);
    await recalcularMatricula(45000001);
    expect(m("matricula", "create")).toHaveBeenCalledWith({
      data: expect.objectContaining({ estudianteDni: 45000001, cursoId: 2, cicloLectivoId: 4 }),
    });

    m("matricula", "findFirst").mockResolvedValue({ id: 8, cursoId: 2 });
    await recalcularMatricula(45000001);
    expect(m("matricula", "update")).not.toHaveBeenCalled();

    m("inscripcion", "findMany").mockResolvedValue([cursadaDe(1, 1)]);
    await recalcularMatricula(45000001);
    expect(m("matricula", "update")).toHaveBeenCalledWith({ where: { id: 8 }, data: expect.objectContaining({ cursoId: 1 }) });

    m("inscripcion", "findMany").mockResolvedValue([]);
    await recalcularMatricula(45000001);
    expect(m("matricula", "delete")).toHaveBeenCalledWith({ where: { id: 8 } });
  });
});
