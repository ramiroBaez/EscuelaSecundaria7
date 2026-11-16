// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import { recalcularEstado } from "../services/estadoEstudiante.service";

const PREFIJO = "__test_reglas_db_";

async function loginComo(email: string, contrasenia: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, contrasenia });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

describe("Reglas académicas y estados automáticos (con DB y seed)", () => {
  let tokenAdmin = "";
  let cicloActualId = 0;

  const cargaIds: number[] = [];
  const inscripcionIds: number[] = [];
  const periodoIds: number[] = [];
  const cursadaIds: number[] = [];
  const asistenciaIds: number[] = [];
  const matriculaIds: number[] = [];
  const estudianteDnis: number[] = [];
  const contactoDnis: number[] = [];
  const domicilioIds: number[] = [];
  const cursoIds: number[] = [];
  const materiaIds: number[] = [];
  const aulaIds: number[] = [];
  const cicloIds: number[] = [];

  beforeAll(async () => {
    const cicloActual = await prisma.cicloLectivo.findFirstOrThrow({ where: { actual: true } });
    cicloActualId = cicloActual.id;
    tokenAdmin = await loginComo("adiaz@ees7.edu.ar", "adiaz2026");
  });

  afterAll(async () => {
    if (cargaIds.length > 0) {
      await prisma.cargaNumerica.deleteMany({ where: { id: { in: cargaIds } } });
    }
    if (inscripcionIds.length > 0) {
      await prisma.inscripcion.deleteMany({ where: { id: { in: inscripcionIds } } });
    }
    if (periodoIds.length > 0) {
      await prisma.periodoCarga.deleteMany({ where: { id: { in: periodoIds } } });
    }
    if (cursadaIds.length > 0) {
      await prisma.cursada.deleteMany({ where: { id: { in: cursadaIds } } });
    }
    if (asistenciaIds.length > 0) {
      await prisma.asistenciaInstitucional.deleteMany({ where: { id: { in: asistenciaIds } } });
    }
    if (matriculaIds.length > 0) {
      await prisma.matricula.deleteMany({ where: { id: { in: matriculaIds } } });
    }
    if (contactoDnis.length > 0) {
      await prisma.contactoEmergencia.deleteMany({ where: { dni: { in: contactoDnis } } });
    }
    if (estudianteDnis.length > 0) {
      await prisma.estudiante.deleteMany({ where: { dni: { in: estudianteDnis } } });
    }
    if (domicilioIds.length > 0) {
      await prisma.domicilio.deleteMany({ where: { id: { in: domicilioIds } } });
    }
    if (cursoIds.length > 0) {
      await prisma.curso.deleteMany({ where: { id: { in: cursoIds } } });
    }
    if (materiaIds.length > 0) {
      await prisma.materia.deleteMany({ where: { id: { in: materiaIds } } });
    }
    if (aulaIds.length > 0) {
      await prisma.aula.deleteMany({ where: { id: { in: aulaIds } } });
    }
    if (cicloIds.length > 0) {
      await prisma.cicloLectivo.deleteMany({ where: { id: { in: cicloIds } } });
    }

    await prisma.$disconnect();
  });

  async function crearEstudianteTemporal(dni: number, email: string) {
    const auth = { Authorization: `Bearer ${tokenAdmin}` };
    const contactoDni = dni + 1000;
    estudianteDnis.push(dni);
    contactoDnis.push(contactoDni);

    const res = await request(app)
      .post("/api/estudiantes")
      .set(auth)
      .send({
        activo: true,
        apellido: `${PREFIJO}Est`,
        nombre: "Prueba",
        cuil: `20-${dni}-1`,
        dni,
        email,
        telefono: "1155550000",
        folio: 1,
        libro: 1,
        fechaNacimiento: "2010-05-10",
        nacionalidad: "Argentina",
        domicilio: { calle: `${PREFIJO}Calle`, numero: dni % 10000 },
        contactosEmergencia: [
          {
            apellido: `${PREFIJO}Tutor`,
            nombre: "Responsable",
            cuil: `27-${contactoDni}-2`,
            dni: contactoDni,
            email: `tutor.${dni}@ees7.edu.ar`,
            telefono: "1155559999",
          },
        ],
      });
    expect(res.status).toBe(201);
    domicilioIds.push(res.body.domicilioId);
    return res.body as { id: number; dni: number; estado: string };
  }

  it("recalcularRegularidad pasa a Libre al bajar del 75% de asistencia y vuelve a Regular al subir", async () => {
    const auth = { Authorization: `Bearer ${tokenAdmin}` };
    const est = await crearEstudianteTemporal(92000001, "reg1.testdb@ees7.edu.ar");

    const curso = await prisma.curso.create({
      data: { nivel: 2, nombre: `${PREFIJO}2A`, turno: "Maniana", activo: true },
    });
    cursoIds.push(curso.id);

    const materia = await prisma.materia.create({
      data: { nombre: `${PREFIJO}Mat`, nivel: 2, activo: true },
    });
    materiaIds.push(materia.id);

    const aula = await prisma.aula.create({
      data: { nombre: `${PREFIJO}Aula`, capacidad: 30, habilitada: true },
    });
    aulaIds.push(aula.id);

    const matricula = await prisma.matricula.create({
      data: { estudianteDni: est.dni, cursoId: curso.id, cicloLectivoId: cicloActualId, fecha: "2026-03-01" },
    });
    matriculaIds.push(matricula.id);

    const cursada = await prisma.cursada.create({
      data: {
        cursoId: curso.id,
        materiaId: materia.id,
        aulaId: aula.id,
        cicloLectivoId: cicloActualId,
        tipo: "Curricular",
        cantidadClases: 10,
      },
    });
    cursadaIds.push(cursada.id);

    const hoy = new Date().toISOString().slice(0, 10);
    const periodo = await prisma.periodoCarga.create({
      data: {
        cicloLectivoId: cicloActualId,
        fechaIni: "2000-01-01",
        fechaFin: hoy > "2099-12-31" ? hoy : "2099-12-31",
        tipo: "Numerica",
        descripcion: `${PREFIJO}Periodo`,
      },
    });
    periodoIds.push(periodo.id);

    const inscRes = await request(app)
      .post("/api/inscripciones")
      .set(auth)
      .send({
        estudianteDni: est.dni,
        cursadaId: cursada.id,
        tipo: "Normal",
        fecha: "2026-03-10",
      });
    expect(inscRes.status).toBe(201);
    const inscId = inscRes.body.id as number;
    inscripcionIds.push(inscId);
    expect(inscRes.body.estado).toBe("Regular");

    // 3 inasistencias sobre 10 clases = 70% (< 75%) -> Libre
    const cargaRes = await request(app)
      .post("/api/cargas-numericas")
      .set(auth)
      .send({
        inscripcionId: inscId,
        periodoCargaId: periodo.id,
        inasistencias: 3,
        calificacion: 8,
      });
    expect(cargaRes.status).toBe(201);
    const cargaId = cargaRes.body.id as number;
    cargaIds.push(cargaId);

    const inscLibre = await prisma.inscripcion.findUniqueOrThrow({ where: { id: inscId } });
    expect(inscLibre.estado).toBe("Libre");

    // Corregir a 2 inasistencias sobre 10 clases = 80% (>= 75%) -> vuelve a Regular
    const updRes = await request(app)
      .put(`/api/cargas-numericas/${cargaId}`)
      .set(auth)
      .send({ inasistencias: 2 });
    expect(updRes.status).toBe(200);

    const inscRegular = await prisma.inscripcion.findUniqueOrThrow({ where: { id: inscId } });
    expect(inscRegular.estado).toBe("Regular");
  });

  it("estado del estudiante pasa a Libre con más de 28 faltas institucionales y vuelve a Regular al justificar", async () => {
    const auth = { Authorization: `Bearer ${tokenAdmin}` };
    const est = await crearEstudianteTemporal(92000002, "est2.testdb@ees7.edu.ar");

    const curso = await prisma.curso.create({
      data: { nivel: 3, nombre: `${PREFIJO}3A`, turno: "Maniana", activo: true },
    });
    cursoIds.push(curso.id);

    const mat = await prisma.matricula.create({
      data: { estudianteDni: est.dni, cursoId: curso.id, cicloLectivoId: cicloActualId, fecha: "2026-03-01" },
    });
    matriculaIds.push(mat.id);

    const cicloActual = await prisma.cicloLectivo.findUniqueOrThrow({ where: { id: cicloActualId } });
    const fechaBase = new Date(`${cicloActual.fechaIni}T12:00:00Z`);

    // Cargar 28 faltas completas (28 <= 28 -> sigue Regular)
    const filas28 = Array.from({ length: 28 }, (_, i) => {
      const d = new Date(fechaBase);
      d.setUTCDate(d.getUTCDate() + i);
      return {
        estudianteDni: est.dni,
        fecha: d.toISOString().slice(0, 10),
        tipo: "FaltaCompleta" as const,
        justificada: false,
      };
    });
    await prisma.asistenciaInstitucional.createMany({ data: filas28 });
    const creadas = await prisma.asistenciaInstitucional.findMany({ where: { estudianteDni: est.dni } });
    asistenciaIds.push(...creadas.map((a) => a.id));

    await recalcularEstado(est.dni);
    const con28 = await prisma.estudiante.findUniqueOrThrow({ where: { dni: est.dni } });
    expect(con28.estado).toBe("Regular");

    // Sumar 1 media falta vía API -> 28.5 (> 28) -> pasa a Libre
    const d29 = new Date(fechaBase);
    d29.setUTCDate(d29.getUTCDate() + 28);
    const mediaRes = await request(app)
      .post("/api/asistencias-institucionales")
      .set(auth)
      .send({
        estudianteDni: est.dni,
        fecha: d29.toISOString().slice(0, 10),
        tipo: "MediaFalta",
        justificada: false,
      });
    expect(mediaRes.status).toBe(201);
    asistenciaIds.push(mediaRes.body.id);

    const con28yMedia = await prisma.estudiante.findUniqueOrThrow({ where: { dni: est.dni } });
    expect(con28yMedia.estado).toBe("Libre");

    // Justificar una falta completa vía API -> baja a 27.5 -> vuelve a Regular
    const justRes = await request(app)
      .put(`/api/asistencias-institucionales/${creadas[0].id}`)
      .set(auth)
      .send({ justificada: true });
    expect(justRes.status).toBe(200);

    const trasJustificar = await prisma.estudiante.findUniqueOrThrow({ where: { dni: est.dni } });
    expect(trasJustificar.estado).toBe("Regular");
  });

  it("marca Desertor si tuvo matrícula en el ciclo anterior sin matrícula actual, y vuelve a Regular al matricularse", async () => {
    const auth = { Authorization: `Bearer ${tokenAdmin}` };
    const est = await crearEstudianteTemporal(92000003, "des.testdb@ees7.edu.ar");

    const cicloAnterior = await prisma.cicloLectivo.findFirstOrThrow({
      where: { actual: false },
      orderBy: { fechaFin: "desc" },
    });
    const curso = await prisma.curso.create({
      data: { nivel: 4, nombre: `${PREFIJO}4A`, turno: "Tarde", activo: true },
    });
    cursoIds.push(curso.id);

    const matAnterior = await prisma.matricula.create({
      data: {
        estudianteDni: est.dni,
        cursoId: curso.id,
        cicloLectivoId: cicloAnterior.id,
        fecha: cicloAnterior.fechaIni,
      },
    });
    matriculaIds.push(matAnterior.id);

    await recalcularEstado(est.dni);
    const desertor = await prisma.estudiante.findUniqueOrThrow({ where: { dni: est.dni } });
    expect(desertor.estado).toBe("Desertor");

    // Matricular en el ciclo actual vía API -> vuelve a Regular
    const matActualRes = await request(app)
      .post("/api/matriculas")
      .set(auth)
      .send({
        estudianteDni: est.dni,
        cursoId: curso.id,
        cicloLectivoId: cicloActualId,
        fecha: "2026-03-05",
      });
    expect(matActualRes.status).toBe(201);
    matriculaIds.push(matActualRes.body.id);

    const regular = await prisma.estudiante.findUniqueOrThrow({ where: { dni: est.dni } });
    expect(regular.estado).toBe("Regular");
  });
});
