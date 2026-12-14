import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "../config/prisma";
import { usuarioAutenticado } from "../test/helpers";
import {
  ALCANCE_TOTAL,
  alcanceDe,
  filtroCargaPorCursada,
  filtroCursada,
  filtroCurso,
  filtroEstudiante,
  filtroEstudianteDni,
  resolverAlcance,
} from "./alcance.service";

vi.mock("../config/prisma", async () => (await import("../test/helpers")).crearModuloPrismaFalso());

const asignacionFindMany = vi.mocked(prisma.asignacionHoraria.findMany);
const cursadaFindMany = vi.mocked(prisma.cursada.findMany);
const matriculaFindMany = vi.mocked(prisma.matricula.findMany);
const inscripcionFindMany = vi.mocked(prisma.inscripcion.findMany);

beforeEach(() => {
  asignacionFindMany.mockReset().mockResolvedValue([]);
  cursadaFindMany.mockReset().mockResolvedValue([]);
  matriculaFindMany.mockReset().mockResolvedValue([]);
  inscripcionFindMany.mockReset().mockResolvedValue([]);
});

describe("resolverAlcance", () => {
  it.each(["Administrador", "Directivo", "Vicedirectivo", "Secretario", "Prosecretario", "EMATP"])(
    "para el rol %s devuelve ALCANCE_TOTAL sin consultar la base",
    async (rol) => {
      const alcance = await resolverAlcance(usuarioAutenticado(rol));

      expect(alcance).toEqual(ALCANCE_TOTAL);
      expect(asignacionFindMany).not.toHaveBeenCalled();
    },
  );

  it("si un usuario combina un rol acotado y uno sin restricción, prevalece ALCANCE_TOTAL", async () => {
    const alcance = await resolverAlcance(
      usuarioAutenticado("Docente", { roles: ["Docente", "Directivo"] }),
    );

    expect(alcance).toEqual(ALCANCE_TOTAL);
    expect(asignacionFindMany).not.toHaveBeenCalled();
  });

  it("Preceptor queda limitado a los cursos de sus asignaciones, sus cursadas y sus matriculados del ciclo actual", async () => {
    asignacionFindMany.mockResolvedValue([
      {
        tipoCargo: "Preceptor",
        cursos: [{ id: 10 }, { id: 20 }],
        bloquesHorarios: [],
      },
    ] as never);
    cursadaFindMany.mockResolvedValue([{ id: 100 }, { id: 101 }] as never);
    matriculaFindMany.mockResolvedValue([{ estudianteDni: 45000001 }] as never);
    inscripcionFindMany.mockResolvedValue([{ estudianteDni: 45000002 }] as never);

    const alcance = await resolverAlcance(usuarioAutenticado("Preceptor", { personalId: 5 }));

    expect(asignacionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          personalId: 5,
          tipoCargo: { in: ["Preceptor"] },
          fechaIni: { lte: expect.any(String) },
          OR: [{ fechaFin: null }, { fechaFin: { gte: expect.any(String) } }],
        }),
      }),
    );
    // Solo las cursadas del ciclo lectivo actual de sus cursos.
    expect(cursadaFindMany).toHaveBeenCalledWith({
      where: { cursoId: { in: [10, 20] }, cicloLectivo: { actual: true } },
      select: { id: true },
    });
    expect(matriculaFindMany).toHaveBeenCalledWith({
      where: { cursoId: { in: [10, 20] }, cicloLectivo: { actual: true } },
      select: { estudianteDni: true },
    });
    expect(alcance).toEqual({
      cursosIds: [10, 20],
      cursadasIds: [100, 101],
      estudiantesDni: [45000001, 45000002],
    });
  });

  it("Profesor (Docente) queda limitado a las cursadas de sus bloques horarios (ignorando bloques sin cursada)", async () => {
    asignacionFindMany.mockResolvedValue([
      {
        tipoCargo: "Profesor",
        cursos: [],
        bloquesHorarios: [
          { cursada: { id: 200, cursoId: 12 } },
          { cursada: null },
        ],
      },
    ] as never);
    inscripcionFindMany.mockResolvedValue([{ estudianteDni: 46000001 }] as never);

    const alcance = await resolverAlcance(usuarioAutenticado("Docente", { personalId: 8 }));

    expect(asignacionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          personalId: 8,
          tipoCargo: { in: ["Profesor"] },
          OR: [{ fechaFin: null }, { fechaFin: { gte: expect.any(String) } }],
        }),
      }),
    );
    expect(cursadaFindMany).not.toHaveBeenCalled();
    expect(matriculaFindMany).not.toHaveBeenCalled();
    // También los que intensifican en sus cursadas.
    expect(inscripcionFindMany).toHaveBeenCalledWith({
      where: { OR: [{ cursadaId: { in: [200] } }, { cursadaIntensificacionId: { in: [200] } }] },
      select: { estudianteDni: true },
    });
    expect(alcance).toEqual({
      cursosIds: [12],
      cursadasIds: [200],
      estudiantesDni: [46000001],
    });
  });

  it("usuario con roles Docente + Preceptor obtiene la unión deduplicada de ambos alcances", async () => {
    asignacionFindMany.mockResolvedValue([
      {
        tipoCargo: "Preceptor",
        cursos: [{ id: 10 }],
        bloquesHorarios: [],
      },
      {
        tipoCargo: "Profesor",
        cursos: [],
        bloquesHorarios: [{ cursada: { id: 100, cursoId: 10 } }, { cursada: { id: 300, cursoId: 30 } }],
      },
    ] as never);
    cursadaFindMany.mockResolvedValue([{ id: 100 }, { id: 101 }] as never);
    matriculaFindMany.mockResolvedValue([{ estudianteDni: 111 }] as never);
    inscripcionFindMany.mockResolvedValue([{ estudianteDni: 111 }, { estudianteDni: 222 }] as never);

    const alcance = await resolverAlcance(
      usuarioAutenticado("Docente", { personalId: 9, roles: ["Docente", "Preceptor"] }),
    );

    expect(asignacionFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          personalId: 9,
          tipoCargo: { in: ["Preceptor", "Profesor"] },
          OR: [{ fechaFin: null }, { fechaFin: { gte: expect.any(String) } }],
        }),
      }),
    );
    expect(alcance.cursosIds).toEqual(expect.arrayContaining([10, 30]));
    expect(alcance.cursosIds).toHaveLength(2);
    expect(alcance.cursadasIds).toEqual(expect.arrayContaining([100, 101, 300]));
    expect(alcance.cursadasIds).toHaveLength(3);
    expect(alcance.estudiantesDni).toEqual(expect.arrayContaining([111, 222]));
    expect(alcance.estudiantesDni).toHaveLength(2);
  });

  it("un rol que no está en la lista blanca (p. ej. creado a mano) queda restringido, no con ALCANCE_TOTAL", async () => {
    const alcance = await resolverAlcance(usuarioAutenticado("Docente", { roles: ["Auditor"] }));

    expect(alcance).toEqual({ cursosIds: [], cursadasIds: [], estudiantesDni: [] });
  });

  it("Preceptor sin asignaciones devuelve listas vacías (no null)", async () => {
    asignacionFindMany.mockResolvedValue([] as never);

    const alcance = await resolverAlcance(usuarioAutenticado("Preceptor"));

    expect(alcance).toEqual({
      cursosIds: [],
      cursadasIds: [],
      estudiantesDni: [],
    });
  });
});

describe("alcanceDe", () => {
  it("devuelve ALCANCE_TOTAL cuando usuario es undefined", async () => {
    const alcance = await alcanceDe(undefined);

    expect(alcance).toEqual(ALCANCE_TOTAL);
    expect(asignacionFindMany).not.toHaveBeenCalled();
  });

  it("delega en resolverAlcance cuando hay usuario", async () => {
    const alcance = await alcanceDe(usuarioAutenticado("Preceptor"));

    expect(asignacionFindMany).toHaveBeenCalledTimes(1);
    expect(alcance).toEqual({ cursosIds: [], cursadasIds: [], estudiantesDni: [] });
  });
});

describe("constructores de filtros", () => {
  it("con ALCANCE_TOTAL devuelven objeto vacío", () => {
    expect(filtroEstudianteDni(ALCANCE_TOTAL)).toEqual({});
    expect(filtroEstudiante(ALCANCE_TOTAL)).toEqual({});
    expect(filtroCursada(ALCANCE_TOTAL)).toEqual({});
    expect(filtroCurso(ALCANCE_TOTAL)).toEqual({});
    expect(filtroCargaPorCursada(ALCANCE_TOTAL)).toEqual({});
  });

  it("con alcance restringido devuelven el where esperado", () => {
    const alcance = {
      cursosIds: [1, 2],
      cursadasIds: [10],
      estudiantesDni: [40123456],
    };

    expect(filtroEstudianteDni(alcance)).toEqual({ estudianteDni: { in: [40123456] } });
    expect(filtroEstudiante(alcance)).toEqual({ dni: { in: [40123456] } });
    expect(filtroCursada(alcance)).toEqual({ cursadaId: { in: [10] } });
    expect(filtroCurso(alcance)).toEqual({ cursoId: { in: [1, 2] } });
    expect(filtroCargaPorCursada(alcance)).toEqual({
      inscripcion: { OR: [{ cursadaId: { in: [10] } }, { cursadaIntensificacionId: { in: [10] } }] },
    });
  });

  it("con listas vacías restringe con { in: [] } para no exponer filas", () => {
    const vacio = { cursosIds: [], cursadasIds: [], estudiantesDni: [] };

    expect(filtroEstudianteDni(vacio)).toEqual({ estudianteDni: { in: [] } });
    expect(filtroEstudiante(vacio)).toEqual({ dni: { in: [] } });
    expect(filtroCursada(vacio)).toEqual({ cursadaId: { in: [] } });
    expect(filtroCurso(vacio)).toEqual({ cursoId: { in: [] } });
    expect(filtroCargaPorCursada(vacio)).toEqual({
      inscripcion: { OR: [{ cursadaId: { in: [] } }, { cursadaIntensificacionId: { in: [] } }] },
    });
  });
});
