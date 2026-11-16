import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { Prisma } from "../generated/prisma/client";
import { firmarToken, usuarioDeRol } from "../test/helpers";

vi.mock("../config/prisma", async () =>
  (await import("../test/helpers")).crearModuloPrismaFalso(),
);

const usuarioFindUnique = vi.mocked(prisma.usuario.findUnique);

type RecursoConfig = {
  ruta: string;
  modelo: keyof typeof prisma;
  payloadValido: Record<string, unknown>;
  payloadUpdate?: Record<string, unknown>;
  tienePatch?: boolean;
  usaFindFirstEnGetById?: boolean;
  /** Prepara los datos que exigen las reglas de negocio del service (antes de POST/PUT/DELETE). */
  preparar?: () => void;
  /** El recurso no tiene alta propia (POST). */
  sinPost?: boolean;
  /** El recurso no tiene borrado físico propio (DELETE). */
  sinDelete?: boolean;
};

const m = (modelo: string, metodo: string) =>
  (prisma as unknown as Record<string, Record<string, ReturnType<typeof vi.fn>>>)[modelo][metodo];

/** Período abierto (todo el rango) del ciclo 1, del tipo pedido. */
const periodoAbierto = (tipo: string) => ({
  id: 1,
  descripcion: "Período de prueba",
  tipo,
  cicloLectivoId: 1,
  fechaIni: "2000-01-01",
  fechaFin: "2999-12-31",
});

/** Inscripción Regular de un estudiante activo, con lo que leen las reglas de las cargas y el rendimiento. */
const inscripcionParaCarga = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  tipo: "Normal",
  estado: "Regular",
  estudiante: { activo: true },
  cursada: { id: 1, cicloLectivoId: 1, cantidadClases: 0 },
  cursadaIntensificacion: null,
  cargasNumericas: [],
  cargasValorativas: [],
  cargasIntensificacion: [],
  ...extra,
});

const RECURSOS: RecursoConfig[] = [
  {
    ruta: "/api/asignaciones-horarias",
    modelo: "asignacionHoraria",
    payloadValido: {
      personalId: 1,
      tipoCargo: "Profesor",
      situacionRevista: "Titular",
      fechaIni: "2026-03-01",
    },
    preparar: () => m("personal", "findUnique").mockResolvedValue({ id: 1, activo: true, usuario: null }),
  },
  {
    ruta: "/api/asistencias-institucionales",
    modelo: "asistenciaInstitucional",
    payloadValido: {
      estudianteDni: 45678901,
      fecha: "2026-04-10",
      tipo: "AsistenciaCompleta",
      justificada: true,
    },
    usaFindFirstEnGetById: true,
  },
  {
    ruta: "/api/aulas",
    modelo: "aula",
    payloadValido: { nombre: "Aula 1", capacidad: 30, habilitada: true },
    tienePatch: true,
  },
  {
    ruta: "/api/bloques-horarios",
    modelo: "bloqueHorario",
    payloadValido: { dia: "Lunes", horaIni: "08:00", horaFin: "09:20" },
  },
  {
    ruta: "/api/cargas-intensificacion",
    modelo: "cargaIntensificacion",
    payloadValido: { inscripcionId: 1, periodoCargaId: 1, calificacionFinal: 7 },
    usaFindFirstEnGetById: true,
    preparar: () => {
      m("periodoCarga", "findUnique").mockResolvedValue(periodoAbierto("Intensificacion"));
      m("inscripcion", "findUnique").mockResolvedValue(inscripcionParaCarga({ cursadaIntensificacion: { id: 2, cicloLectivoId: 1 } }));
      m("cargaIntensificacion", "findUniqueOrThrow").mockResolvedValue({ id: 1, inscripcionId: 1, periodoCargaId: 1 });
    },
  },
  {
    ruta: "/api/cargas-numericas",
    modelo: "cargaNumerica",
    payloadValido: { inscripcionId: 1, periodoCargaId: 1, calificacion: 8, inasistencias: 1 },
    usaFindFirstEnGetById: true,
    preparar: () => {
      m("periodoCarga", "findUnique").mockResolvedValue(periodoAbierto("Numerica"));
      m("inscripcion", "findUnique").mockResolvedValue(inscripcionParaCarga());
      m("cargaNumerica", "findUniqueOrThrow").mockResolvedValue({ id: 1, inscripcionId: 1, periodoCargaId: 1, inasistencias: 0 });
    },
  },
  {
    ruta: "/api/cargas-valorativas",
    modelo: "cargaValorativa",
    payloadValido: { inscripcionId: 1, periodoCargaId: 1, calificacion: "TEA", inasistencias: 0 },
    usaFindFirstEnGetById: true,
    preparar: () => {
      m("periodoCarga", "findUnique").mockResolvedValue(periodoAbierto("Valorativa"));
      m("inscripcion", "findUnique").mockResolvedValue(inscripcionParaCarga());
      m("cargaValorativa", "findUniqueOrThrow").mockResolvedValue({ id: 1, inscripcionId: 1, periodoCargaId: 1, inasistencias: 0 });
    },
  },
  {
    ruta: "/api/ciclos-lectivos",
    modelo: "cicloLectivo",
    payloadValido: { fechaIni: "2026-03-01", fechaFin: "2026-12-18", actual: false },
    tienePatch: true,
    preparar: () => m("cicloLectivo", "findUnique").mockResolvedValue({ id: 1, actual: false }),
  },
  {
    ruta: "/api/contactos-emergencia",
    modelo: "contactoEmergencia",
    payloadValido: {
      estudianteDni: 45678901,
      activo: true,
      apellido: "Pérez",
      cuil: "20-12345678-9",
      dni: 12345678,
      email: "contacto@mail.com",
      nombre: "Ana",
      telefono: "1122334455",
    },
    tienePatch: true,
    usaFindFirstEnGetById: true,
  },
  {
    ruta: "/api/cursadas",
    modelo: "cursada",
    payloadValido: {
      cantidadClases: 30,
      tipo: "Curricular",
      cursoId: 1,
      materiaId: 1,
      aulaId: 1,
      cicloLectivoId: 1,
    },
    preparar: () => {
      m("curso", "findUnique").mockResolvedValue({ id: 1, nivel: 1, activo: true });
      m("materia", "findUnique").mockResolvedValue({ id: 1, nivel: 1, activo: true });
      m("aula", "findUnique").mockResolvedValue({ id: 1, habilitada: true });
      m("cursada", "findUnique").mockResolvedValue({ id: 1, cursoId: 1, materiaId: 1, aulaId: 1, cicloLectivoId: 1 });
    },
  },
  {
    ruta: "/api/cursos",
    modelo: "curso",
    payloadValido: { nivel: 1, nombre: "A", turno: "Maniana", activo: true },
    tienePatch: true,
  },
  {
    ruta: "/api/domicilios",
    modelo: "domicilio",
    payloadValido: { calle: "Mitre", numero: 123 },
    usaFindFirstEnGetById: true,
    sinPost: true,
    sinDelete: true,
  },
  {
    ruta: "/api/estudiantes",
    modelo: "estudiante",
    payloadValido: {
      activo: true,
      apellido: "Gómez",
      cuil: "20-45678901-2",
      dni: 45678901,
      email: "est@mail.com",
      nombre: "Luis",
      telefono: "1133445566",
      folio: 1,
      libro: 1,
      estado: "Regular",
      fechaNacimiento: "2010-05-20",
      nacionalidad: "Argentina",
      domicilio: { calle: "San Martín", numero: 100 },
      contactosEmergencia: [
        {
          apellido: "Gómez",
          cuil: "27-20111222-3",
          dni: 20111222,
          email: "madre@mail.com",
          nombre: "María",
          telefono: "1144556677",
        },
      ],
    },
    payloadUpdate: { nombre: "Luis Editado" },
    tienePatch: true,
    usaFindFirstEnGetById: true,
  },
  {
    ruta: "/api/inscripciones",
    modelo: "inscripcion",
    payloadValido: {
      estudianteDni: 45678901,
      cursadaId: 1,
      tipo: "Normal",
      fecha: "2026-03-10",
    },
    usaFindFirstEnGetById: true,
    preparar: () => {
      m("estudiante", "findUnique").mockResolvedValue({ dni: 45678901, activo: true, estado: "Regular" });
      m("cursada", "findUnique").mockResolvedValue({
        id: 1,
        cicloLectivoId: 1,
        materiaId: 1,
        aula: { capacidad: 30 },
        bloquesHorarios: [],
      });
      m("matricula", "findFirst").mockResolvedValue({ id: 1 });
      m("inscripcion", "findUniqueOrThrow").mockResolvedValue({
        id: 1,
        estudianteDni: 45678901,
        cursadaId: 1,
        tipo: "Normal",
        estado: "Regular",
        fecha: "2026-03-10",
        notaFinal: null,
        cursadaIntensificacionId: null,
        _count: { cargasNumericas: 0, cargasValorativas: 0, cargasIntensificacion: 0 },
      });
    },
  },
  {
    ruta: "/api/inscripciones-mesa",
    modelo: "inscripcionMesa",
    payloadValido: {
      mesaId: 1,
      estudianteDni: 45678901,
      fechaInscripcion: "2026-11-20",
      asistio: false,
    },
    preparar: () => {
      m("mesasDeExamen", "findUnique").mockResolvedValue({ id: 1, materiaId: 1, fecha: "2999-12-10", cupo: 20 });
      m("estudiante", "findUnique").mockResolvedValue({ dni: 45678901, activo: true, estado: "Egresado" });
      m("inscripcion", "findMany").mockResolvedValue([{ estado: "Desaprobado", cursada: { materiaId: 1 } }]);
      m("inscripcionMesa", "count").mockResolvedValue(0);
      m("inscripcionMesa", "findUnique").mockResolvedValue({
        id: 1,
        mesaId: 1,
        estudianteDni: 45678901,
        fechaInscripcion: "2026-11-20",
        nota: null,
        asistio: false,
      });
    },
  },
  {
    ruta: "/api/materias",
    modelo: "materia",
    payloadValido: { nombre: "Matemática", nivel: 1, activo: true },
    tienePatch: true,
  },
  {
    ruta: "/api/matriculas",
    modelo: "matricula",
    payloadValido: {
      estudianteDni: 45678901,
      cursoId: 1,
      cicloLectivoId: 1,
      fecha: "2026-03-01",
    },
    usaFindFirstEnGetById: true,
  },
  {
    ruta: "/api/mesas-examen",
    modelo: "mesasDeExamen",
    payloadValido: {
      materiaId: 1,
      personalId: 1,
      cicloLectivoId: 1,
      fecha: "2026-12-10",
      hora: "09:00",
      cupo: 20,
    },
    preparar: () => {
      m("mesasDeExamen", "findUnique").mockResolvedValue({
        id: 1,
        materiaId: 1,
        personalId: 1,
        cicloLectivoId: 1,
        fecha: "2026-12-10",
        hora: "09:00",
        cupo: 20,
      });
      m("inscripcionMesa", "count").mockResolvedValue(0);
    },
  },
  {
    ruta: "/api/orientaciones",
    modelo: "orientacion",
    payloadValido: { nombre: "Informática", activo: true },
    tienePatch: true,
  },
  {
    ruta: "/api/periodos-carga",
    modelo: "periodoCarga",
    payloadValido: {
      descripcion: "Primer trimestre",
      fechaIni: "2026-03-01",
      fechaFin: "2026-05-31",
      tipo: "Numerica",
      cicloLectivoId: 1,
    },
    preparar: () =>
      m("periodoCarga", "findUnique").mockResolvedValue({
        id: 1,
        descripcion: "Primer trimestre",
        fechaIni: "2026-03-01",
        fechaFin: "2026-05-31",
        tipo: "Numerica",
        cicloLectivoId: 1,
      }),
  },
  {
    ruta: "/api/permisos",
    modelo: "permiso",
    payloadValido: { codigo: "p1", descripcion: "Ver cursos" },
    payloadUpdate: { descripcion: "Ver cursos (editado)" },
  },
  {
    ruta: "/api/personal",
    modelo: "personal",
    payloadValido: {
      activo: true,
      apellido: "Díaz",
      cuil: "20-11111111-1",
      dni: 11111111,
      email: "adiaz@ees7.edu.ar",
      nombre: "Ana",
      telefono: "1122334455",
      fechaIngreso: "2020-03-01",
    },
    tienePatch: true,
    preparar: () => m("personal", "findUnique").mockResolvedValue({ id: 1, activo: true, usuario: null }),
  },
  {
    ruta: "/api/roles",
    modelo: "rol",
    payloadValido: { nombre: "Auxiliar" },
    preparar: () => m("rol", "findUnique").mockResolvedValue({ id: 1, nombre: "Auxiliar" }),
  },
  {
    ruta: "/api/usuarios",
    modelo: "usuario",
    payloadValido: { personalId: 1, activo: true, contrasenia: "Clave1234" },
    payloadUpdate: { activo: false },
    tienePatch: true,
    sinPost: true,
    preparar: () => m("usuario", "count").mockResolvedValue(1),
  },
];

function authComo(rol: string) {
  usuarioFindUnique.mockResolvedValue(usuarioDeRol(rol) as never);
  return { Authorization: `Bearer ${firmarToken(1)}` };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Rutas permitidas y controllers (integración sin DB)", () => {
  describe.each(RECURSOS)("$ruta", ({ ruta, modelo, payloadValido, payloadUpdate, tienePatch, usaFindFirstEnGetById, preparar, sinPost, sinDelete }) => {
    const mockModelo = prisma[modelo] as unknown as Record<string, ReturnType<typeof vi.fn>>;

    it("GET lista devuelve 200 y un arreglo", async () => {
      mockModelo.findMany.mockResolvedValueOnce([{ id: 1 }]);

      const res = await request(app).get(ruta).set(authComo("Administrador"));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ id: 1 }]);
    });

    it("GET /:id inexistente devuelve 404", async () => {
      const headers = authComo("Administrador");

      if (modelo === "usuario") {
        usuarioFindUnique
          .mockResolvedValueOnce(usuarioDeRol("Administrador") as never)
          .mockResolvedValueOnce(null);
      } else if (usaFindFirstEnGetById) {
        mockModelo.findFirst.mockResolvedValueOnce(null);
      } else {
        mockModelo.findUnique.mockResolvedValueOnce(null);
      }

      const res = await request(app).get(`${ruta}/999`).set(headers);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ mensaje: "No encontrado" });
    });

    it.each(["abc", "0", "-1"])("GET /%s con id inválido devuelve 400 con detalle en id", async (id) => {
      const res = await request(app).get(`${ruta}/${id}`).set(authComo("Administrador"));

      expect(res.status).toBe(400);
      expect(res.body.mensaje).toBe("Datos inválidos");
      expect(res.body.detalles).toEqual(
        expect.arrayContaining([expect.objectContaining({ campo: "id" })]),
      );
    });

    it.skipIf(!!sinPost)("POST válido devuelve 201 y POST inválido devuelve 400 con detalles", async () => {
      preparar?.();
      mockModelo.create.mockResolvedValueOnce({ id: 10 });
      if (modelo === "estudiante") {
        vi.mocked(prisma.domicilio.findMany).mockResolvedValueOnce([{ id: 5, calle: "San Martín" }] as never);
      }

      const ok = await request(app).post(ruta).set(authComo("Administrador")).send(payloadValido);
      expect(ok.status).toBe(201);
      expect(ok.body).toEqual({ id: 10 });

      const invalido = await request(app).post(ruta).set(authComo("Administrador")).send({});
      expect(invalido.status).toBe(400);
      expect(invalido.body.mensaje).toBe("Datos inválidos");
      expect(Array.isArray(invalido.body.detalles)).toBe(true);
    });

    it.runIf(!!sinPost)("POST no existe: responde 404", async () => {
      const res = await request(app).post(ruta).set(authComo("Administrador")).send(payloadValido);
      expect(res.status).toBe(404);
    });

    it("PUT, PATCH (si aplica) y DELETE válidos devuelven 200", async () => {
      preparar?.();
      if (usaFindFirstEnGetById) {
        mockModelo.findFirst.mockResolvedValue({ id: 1 } as never);
      }
      if (modelo === "asignacionHoraria") {
        mockModelo.findUnique.mockResolvedValueOnce({
          id: 1,
          tipoCargo: "Profesor",
          fechaIni: "2026-03-01",
          fechaFin: null,
          titularId: null,
          bloquesHorarios: [],
          cursos: [],
        } as never);
      }
      if (modelo === "estudiante") {
        mockModelo.findUniqueOrThrow.mockResolvedValueOnce({ domicilioId: 5 } as never);
      }
      mockModelo.update.mockResolvedValue({ id: 1 });
      mockModelo.delete.mockResolvedValue({ id: 1 });

      const putRes = await request(app)
        .put(`${ruta}/1`)
        .set(authComo("Administrador"))
        .send(payloadUpdate ?? payloadValido);
      expect(putRes.status).toBe(200);

      if (tienePatch) {
        const patchRes = await request(app)
          .patch(`${ruta}/1`)
          .set(authComo("Administrador"));
        expect(patchRes.status).toBe(200);
      }

      const delRes = await request(app)
        .delete(`${ruta}/1`)
        .set(authComo("Administrador"));
      // Sin borrado físico propio, el DELETE no existe.
      expect(delRes.status).toBe(sinDelete ? 404 : 200);
    });
  });

  it("traduce errores de Prisma P2002 en POST y P2003 en DELETE a 409", async () => {
    vi.mocked(prisma.curso.create).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Unique", { code: "P2002", clientVersion: "7.9.1" }),
    );
    const resP2002 = await request(app)
      .post("/api/cursos")
      .set(authComo("Administrador"))
      .send({ nivel: 1, nombre: "A", turno: "Maniana", activo: true });

    expect(resP2002.status).toBe(409);
    expect(resP2002.body).toEqual({ mensaje: "Ya existe un registro con ese valor" });

    vi.mocked(prisma.curso.delete).mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("FK", {
        code: "P2003",
        clientVersion: "7.9.1",
        meta: {
          driverAdapterError: {
            cause: { originalMessage: 'update or delete on table "Curso" violates foreign key constraint' },
          },
        },
      }),
    );
    const resP2003 = await request(app).delete("/api/cursos/1").set(authComo("Administrador"));

    expect(resP2003.status).toBe(409);
    expect(resP2003.body).toEqual({ mensaje: "Hay registros relacionados" });
  });

  it("alcance por fila de punta a punta: Preceptor en GET /api/estudiantes filtra por sus cursos", async () => {
    vi.mocked(prisma.asignacionHoraria.findMany).mockResolvedValueOnce([
      { tipoCargo: "Preceptor", cursos: [{ id: 5 }], bloquesHorarios: [] },
    ] as never);
    vi.mocked(prisma.cursada.findMany).mockResolvedValueOnce([{ id: 50 }] as never);
    vi.mocked(prisma.matricula.findMany).mockResolvedValueOnce([{ estudianteDni: 45111222 }] as never);
    vi.mocked(prisma.inscripcion.findMany).mockResolvedValueOnce([] as never);
    vi.mocked(prisma.estudiante.findMany).mockResolvedValueOnce([{ id: 1, dni: 45111222 }] as never);

    const res = await request(app).get("/api/estudiantes").set(authComo("Preceptor"));

    expect(res.status).toBe(200);
    expect(prisma.estudiante.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { dni: { in: [45111222] } },
      }),
    );
  });

  it("alcance por fila de punta a punta: Docente en GET /api/cargas-numericas filtra por sus cursadas", async () => {
    vi.mocked(prisma.asignacionHoraria.findMany).mockResolvedValueOnce([
      { tipoCargo: "Profesor", cursos: [], bloquesHorarios: [{ cursada: { id: 77, cursoId: 3 } }] },
    ] as never);
    vi.mocked(prisma.inscripcion.findMany).mockResolvedValueOnce([{ estudianteDni: 45999000 }] as never);
    vi.mocked(prisma.cargaNumerica.findMany).mockResolvedValueOnce([{ id: 10 }] as never);

    const res = await request(app).get("/api/cargas-numericas").set(authComo("Docente"));

    expect(res.status).toBe(200);
    expect(prisma.cargaNumerica.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { inscripcion: { OR: [{ cursadaId: { in: [77] } }, { cursadaIntensificacionId: { in: [77] } }] } },
      }),
    );
  });
});
