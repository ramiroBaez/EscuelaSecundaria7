// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";

const PREFIJO = "__test_db_";

async function loginComo(email: string, contrasenia: string): Promise<string> {
  const res = await request(app).post("/api/auth/login").send({ email, contrasenia });
  expect(res.status).toBe(200);
  return res.body.token as string;
}

describe("Integración real contra PostgreSQL y seed", () => {
  let tokenAdmin = "";
  let tokenPreceptor = "";
  let tokenDocente = "";
  let cicloActualOriginalId: number | null = null;

  // IDs/DNIs a limpiar siempre en afterAll
  const aulaIdsCreados: number[] = [];
  const materiaIdsCreados: number[] = [];
  const orientacionIdsCreados: number[] = [];
  const cursoIdsCreados: number[] = [];
  const asignacionIdsCreados: number[] = [];
  const cicloIdsCreados: number[] = [];
  const estudianteDnisCreados: number[] = [];
  const contactoDnisCreados: number[] = [];
  const domicilioIdsCreados: number[] = [];
  const usuarioIdsCreados: number[] = [];
  const personalIdsCreados: number[] = [];

  beforeAll(async () => {
    const cicloActual = await prisma.cicloLectivo.findFirst({ where: { actual: true } });
    cicloActualOriginalId = cicloActual?.id ?? null;

    tokenAdmin = await loginComo("adiaz@ees7.edu.ar", "adiaz2026");
    tokenPreceptor = await loginComo("cgomez@ees7.edu.ar", "cgomez2026");
    tokenDocente = await loginComo("lfernandez@ees7.edu.ar", "lfernandez2026");
  });

  afterAll(async () => {
    // Restaurar ciclo lectivo actual si fue alterado
    if (cicloActualOriginalId !== null) {
      await prisma.cicloLectivo.updateMany({ data: { actual: false } });
      await prisma.cicloLectivo.update({
        where: { id: cicloActualOriginalId },
        data: { actual: true },
      });
    }

    if (asignacionIdsCreados.length > 0) {
      await prisma.asignacionHoraria.deleteMany({
        where: { id: { in: asignacionIdsCreados } },
      });
    }
    if (contactoDnisCreados.length > 0) {
      await prisma.contactoEmergencia.deleteMany({
        where: { dni: { in: contactoDnisCreados } },
      });
    }
    if (estudianteDnisCreados.length > 0) {
      await prisma.estudiante.deleteMany({
        where: { dni: { in: estudianteDnisCreados } },
      });
    }
    if (domicilioIdsCreados.length > 0) {
      await prisma.domicilio.deleteMany({
        where: { id: { in: domicilioIdsCreados } },
      });
    }
    if (usuarioIdsCreados.length > 0) {
      await prisma.usuario.deleteMany({
        where: { id: { in: usuarioIdsCreados } },
      });
    }
    if (personalIdsCreados.length > 0) {
      await prisma.personal.deleteMany({
        where: { id: { in: personalIdsCreados } },
      });
    }
    if (cursoIdsCreados.length > 0) {
      await prisma.curso.deleteMany({
        where: { id: { in: cursoIdsCreados } },
      });
    }
    if (orientacionIdsCreados.length > 0) {
      await prisma.orientacion.deleteMany({
        where: { id: { in: orientacionIdsCreados } },
      });
    }
    if (materiaIdsCreados.length > 0) {
      await prisma.materia.deleteMany({
        where: { id: { in: materiaIdsCreados } },
      });
    }
    if (aulaIdsCreados.length > 0) {
      await prisma.aula.deleteMany({
        where: { id: { in: aulaIdsCreados } },
      });
    }
    if (cicloIdsCreados.length > 0) {
      await prisma.cicloLectivo.deleteMany({
        where: { id: { in: cicloIdsCreados } },
      });
    }

    await prisma.$disconnect();
  });

  describe("1. Ciclo de vida CRUD completo en entidades base", () => {
    it("Aula: POST -> GET -> PUT -> PATCH (baja lógica) -> DELETE", async () => {
      const auth = { Authorization: `Bearer ${tokenAdmin}` };

      const creado = await request(app)
        .post("/api/aulas")
        .set(auth)
        .send({ nombre: `${PREFIJO}Aula`, capacidad: 30, habilitada: true });
      expect(creado.status).toBe(201);
      const id = creado.body.id as number;
      aulaIdsCreados.push(id);

      const getRes = await request(app).get(`/api/aulas/${id}`).set(auth);
      expect(getRes.status).toBe(200);
      expect(getRes.body.nombre).toBe(`${PREFIJO}Aula`);

      const putRes = await request(app)
        .put(`/api/aulas/${id}`)
        .set(auth)
        .send({ capacidad: 35 });
      expect(putRes.status).toBe(200);
      expect(putRes.body.capacidad).toBe(35);

      const patchRes = await request(app).patch(`/api/aulas/${id}`).set(auth);
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.habilitada).toBe(false);

      const delRes = await request(app).delete(`/api/aulas/${id}`).set(auth);
      expect(delRes.status).toBe(200);

      const afterDel = await request(app).get(`/api/aulas/${id}`).set(auth);
      expect(afterDel.status).toBe(404);
    });

    it("Materia: POST -> GET -> PUT -> PATCH -> DELETE", async () => {
      const auth = { Authorization: `Bearer ${tokenAdmin}` };

      const creado = await request(app)
        .post("/api/materias")
        .set(auth)
        .send({ nombre: `${PREFIJO}Materia`, nivel: 2, activo: true });
      expect(creado.status).toBe(201);
      const id = creado.body.id as number;
      materiaIdsCreados.push(id);

      const getRes = await request(app).get(`/api/materias/${id}`).set(auth);
      expect(getRes.status).toBe(200);

      const putRes = await request(app)
        .put(`/api/materias/${id}`)
        .set(auth)
        .send({ nombre: `${PREFIJO}Materia_Editada` });
      expect(putRes.status).toBe(200);
      expect(putRes.body.nombre).toBe(`${PREFIJO}Materia_Editada`);

      const patchRes = await request(app).patch(`/api/materias/${id}`).set(auth);
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.activo).toBe(false);

      const delRes = await request(app).delete(`/api/materias/${id}`).set(auth);
      expect(delRes.status).toBe(200);
    });

    it("Orientacion y Curso: POST -> GET -> PUT -> PATCH -> DELETE", async () => {
      const auth = { Authorization: `Bearer ${tokenAdmin}` };

      const oriRes = await request(app)
        .post("/api/orientaciones")
        .set(auth)
        .send({ nombre: `${PREFIJO}Orientacion`, activo: true });
      expect(oriRes.status).toBe(201);
      const oriId = oriRes.body.id as number;
      orientacionIdsCreados.push(oriId);

      const curRes = await request(app)
        .post("/api/cursos")
        .set(auth)
        .send({
          nivel: 4,
          nombre: `${PREFIJO}4C`,
          turno: "Maniana",
          activo: true,
          orientacionId: oriId,
        });
      expect(curRes.status).toBe(201);
      const curId = curRes.body.id as number;
      cursoIdsCreados.push(curId);

      const curGet = await request(app).get(`/api/cursos/${curId}`).set(auth);
      expect(curGet.status).toBe(200);
      expect(curGet.body.orientacionId).toBe(oriId);

      const curPut = await request(app)
        .put(`/api/cursos/${curId}`)
        .set(auth)
        .send({ turno: "Tarde" });
      expect(curPut.status).toBe(200);
      expect(curPut.body.turno).toBe("Tarde");

      const curPatch = await request(app).patch(`/api/cursos/${curId}`).set(auth);
      expect(curPatch.status).toBe(200);
      expect(curPatch.body.activo).toBe(false);

      const curDel = await request(app).delete(`/api/cursos/${curId}`).set(auth);
      expect(curDel.status).toBe(200);

      const oriPatch = await request(app).patch(`/api/orientaciones/${oriId}`).set(auth);
      expect(oriPatch.status).toBe(200);
      expect(oriPatch.body.activo).toBe(false);

      const oriDel = await request(app).delete(`/api/orientaciones/${oriId}`).set(auth);
      expect(oriDel.status).toBe(200);
    });
  });

  describe("2. Estudiante + Domicilio compartido + reemplazo de contactos", () => {
    it("reutiliza el Domicilio entre hermanos y da de baja contactos anteriores al actualizar", async () => {
      const auth = { Authorization: `Bearer ${tokenAdmin}` };
      const domicilio = { calle: `${PREFIJO}Calle`, numero: 9876 };

      const payload1 = {
        activo: true,
        apellido: `${PREFIJO}Perez`,
        nombre: "Ana",
        cuil: "27910000014",
        dni: 91000001,
        email: "ana.testdb@ees7.edu.ar",
        telefono: "1155550001",
        folio: 101,
        libro: 11,
        estado: "Regular",
        fechaNacimiento: "2010-05-10",
        nacionalidad: "Argentina",
        edad: 15,
        domicilio,
        contactosEmergencia: [
          {
            apellido: `${PREFIJO}Perez`,
            nombre: "Madre",
            cuil: "27910000114",
            dni: 91000011,
            email: "madre.testdb@ees7.edu.ar",
            telefono: "1155550011",
          },
        ],
      };

      const payload2 = {
        ...payload1,
        nombre: "Bruno",
        cuil: "20910000024",
        dni: 91000002,
        email: "bruno.testdb@ees7.edu.ar",
        telefono: "1155550002",
        contactosEmergencia: [
          {
            apellido: `${PREFIJO}Perez`,
            nombre: "Padre",
            cuil: "20910000124",
            dni: 91000012,
            email: "padre.testdb@ees7.edu.ar",
            telefono: "1155550012",
          },
        ],
      };

      estudianteDnisCreados.push(91000001, 91000002);
      contactoDnisCreados.push(91000011, 91000012, 91000013);

      const res1 = await request(app).post("/api/estudiantes").set(auth).send(payload1);
      expect(res1.status).toBe(201);
      domicilioIdsCreados.push(res1.body.domicilioId);

      const res2 = await request(app).post("/api/estudiantes").set(auth).send(payload2);
      expect(res2.status).toBe(201);
      expect(res2.body.domicilioId).toBe(res1.body.domicilioId);

      // Reemplazar contactos del primer estudiante
      const upd = await request(app)
        .put(`/api/estudiantes/${res1.body.id}`)
        .set(auth)
        .send({
          contactosEmergencia: [
            {
              apellido: `${PREFIJO}Perez`,
              nombre: "TutorNuevo",
              cuil: "27910000134",
              dni: 91000013,
              email: "tutor.testdb@ees7.edu.ar",
              telefono: "1155550013",
            },
          ],
        });
      expect(upd.status).toBe(200);

      const contactoViejo = await prisma.contactoEmergencia.findFirst({ where: { dni: 91000011 } });
      const contactoNuevo = await prisma.contactoEmergencia.findFirst({ where: { dni: 91000013 } });
      expect(contactoViejo?.activo).toBe(false);
      expect(contactoNuevo?.activo).toBe(true);
    });
  });

  describe("3. Alcance real con usuarios del seed", () => {
    it("Preceptor (cgomez) solo ve estudiantes inscriptos en sus cursos", async () => {
      const cgomez = await prisma.usuario.findFirstOrThrow({
        where: { personal: { email: "cgomez@ees7.edu.ar" } },
        include: { personal: true },
      });
      const asignaciones = await prisma.asignacionHoraria.findMany({
        where: { personalId: cgomez.personalId, tipoCargo: "Preceptor" },
        include: { cursos: true },
      });
      const cursosPreceptor = asignaciones.flatMap((a) => a.cursos.map((c) => c.id));
      expect(cursosPreceptor.length).toBeGreaterThan(0);

      const totalEstudiantes = await prisma.estudiante.count();
      const res = await request(app)
        .get("/api/estudiantes")
        .set({ Authorization: `Bearer ${tokenPreceptor}` });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body.length).toBeLessThan(totalEstudiantes);

      const inscripcionesPermitidas = await prisma.inscripcion.findMany({
        where: { cursada: { cursoId: { in: cursosPreceptor } } },
        select: { estudianteDni: true },
      });
      const matriculasPermitidas = await prisma.matricula.findMany({
        where: { cursoId: { in: cursosPreceptor } },
        select: { estudianteDni: true },
      });
      const dnisPermitidos = new Set([
        ...inscripcionesPermitidas.map((i) => i.estudianteDni),
        ...matriculasPermitidas.map((m) => m.estudianteDni),
      ]);
      for (const est of res.body as Array<{ dni: number }>) {
        expect(dnisPermitidos.has(est.dni)).toBe(true);
      }
    });

    it("Docente (lfernandez) solo ve cargas numéricas de sus cursadas", async () => {
      const lfernandez = await prisma.usuario.findFirstOrThrow({
        where: { personal: { email: "lfernandez@ees7.edu.ar" } },
      });
      const bloques = await prisma.bloqueHorario.findMany({
        where: { asignaciones: { some: { personalId: lfernandez.personalId } } },
        select: { cursadaId: true },
      });
      const cursadasPropias = bloques
        .map((b) => b.cursadaId)
        .filter((id): id is number => id !== null);
      expect(cursadasPropias.length).toBeGreaterThan(0);

      const inscripcionesPropias = await prisma.inscripcion.findMany({
        where: { cursadaId: { in: cursadasPropias } },
        select: { id: true },
      });
      const inscripcionIds = new Set(inscripcionesPropias.map((i) => i.id));

      const totalCargas = await prisma.cargaNumerica.count();
      const res = await request(app)
        .get("/api/cargas-numericas")
        .set({ Authorization: `Bearer ${tokenDocente}` });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      if (totalCargas > res.body.length) {
        expect(res.body.length).toBeLessThan(totalCargas);
      }
      for (const carga of res.body as Array<{ inscripcionId: number }>) {
        expect(inscripcionIds.has(carga.inscripcionId)).toBe(true);
      }
    });
  });

  describe("4. 403 real sin mutar la base de datos", () => {
    it("Preceptor intentando POST /api/aulas recibe 403 y no crea filas", async () => {
      const antes = await prisma.aula.count();
      const res = await request(app)
        .post("/api/aulas")
        .set({ Authorization: `Bearer ${tokenPreceptor}` })
        .send({ nombre: `${PREFIJO}NoDebeCrearse`, capacidad: 20, habilitada: true });

      expect(res.status).toBe(403);
      const despues = await prisma.aula.count();
      expect(despues).toBe(antes);
    });
  });

  describe("5. Conflictos reales 409 (P2002 / P2003)", () => {
    it("Rol duplicado devuelve 409", async () => {
      const res = await request(app)
        .post("/api/roles")
        .set({ Authorization: `Bearer ${tokenAdmin}` })
        .send({ nombre: "Administrador" });

      expect(res.status).toBe(409);
    });

    it("Permiso con código duplicado devuelve 409", async () => {
      const res = await request(app)
        .post("/api/permisos")
        .set({ Authorization: `Bearer ${tokenAdmin}` })
        .send({ codigo: "p1", descripcion: `${PREFIJO}Duplicado` });

      expect(res.status).toBe(409);
    });

    it("DELETE de Curso con cursadas asociadas devuelve 409", async () => {
      const cursoConCursada = await prisma.curso.findFirstOrThrow({
        where: { cursadas: { some: {} } },
      });

      const res = await request(app)
        .delete(`/api/cursos/${cursoConCursada.id}`)
        .set({ Authorization: `Bearer ${tokenAdmin}` });

      expect(res.status).toBe(409);
    });
  });

  describe("6. AsignacionHoraria: solapamiento de preceptor 409 vs disjunta 201", () => {
    it("rechaza con 409 solapamiento de fechas para Preceptor en el mismo curso y permite tramo disjunto", async () => {
      const auth = { Authorization: `Bearer ${tokenAdmin}` };
      const curso = await prisma.curso.create({
        data: { nivel: 3, nombre: `${PREFIJO}Precep`, turno: "Tarde", activo: true },
      });
      cursoIdsCreados.push(curso.id);

      // Sin cuenta: asignarle un cargo no le suma roles a un usuario del seed.
      const personal = await prisma.personal.findFirstOrThrow({ where: { usuario: null } });

      const primera = await request(app)
        .post("/api/asignaciones-horarias")
        .set(auth)
        .send({
          personalId: personal.id,
          tipoCargo: "Preceptor",
          situacionRevista: "Titular",
          fechaIni: "2028-03-01",
          fechaFin: "2028-06-30",
          cursoIds: [curso.id],
        });
      expect(primera.status).toBe(201);
      asignacionIdsCreados.push(primera.body.id);

      const solapada = await request(app)
        .post("/api/asignaciones-horarias")
        .set(auth)
        .send({
          personalId: personal.id,
          tipoCargo: "Preceptor",
          situacionRevista: "Suplente",
          fechaIni: "2028-05-15",
          fechaFin: "2028-08-15",
          cursoIds: [curso.id],
        });
      expect(solapada.status).toBe(409);

      const disjunta = await request(app)
        .post("/api/asignaciones-horarias")
        .set(auth)
        .send({
          personalId: personal.id,
          tipoCargo: "Preceptor",
          situacionRevista: "Suplente",
          fechaIni: "2028-07-01",
          fechaFin: "2028-12-31",
          cursoIds: [curso.id],
        });
      expect(disjunta.status).toBe(201);
      asignacionIdsCreados.push(disjunta.body.id);
    });
  });

  describe("7. CicloLectivo: alternancia del flag actual", () => {
    it("al crear un CicloLectivo con actual: true desmarca el actual previo", async () => {
      const auth = { Authorization: `Bearer ${tokenAdmin}` };
      const previo = await prisma.cicloLectivo.findFirstOrThrow({ where: { actual: true } });

      const nuevo = await request(app)
        .post("/api/ciclos-lectivos")
        .set(auth)
        .send({ fechaIni: "2099-03-01", fechaFin: "2099-12-15", actual: true });
      expect(nuevo.status).toBe(201);
      const nuevoId = nuevo.body.id as number;
      cicloIdsCreados.push(nuevoId);

      const previoActualizado = await prisma.cicloLectivo.findUniqueOrThrow({ where: { id: previo.id } });
      expect(previoActualizado.actual).toBe(false);

      // Restaurar el ciclo original vía API y eliminar el temporal
      const restaurar = await request(app)
        .put(`/api/ciclos-lectivos/${previo.id}`)
        .set(auth)
        .send({ actual: true });
      expect(restaurar.status).toBe(200);
      expect(restaurar.body.actual).toBe(true);
    });
  });

  describe("8 y 9. Registro real con Personal del seed y bloqueo al desactivar usuario", () => {
    it("permite registrar a tledesma@ees7.edu.ar, hacer login, desactivar el usuario (401 inactivo) y limpia todo", async () => {
      const tledesma = await prisma.personal.findUniqueOrThrow({
        where: { email: "tledesma@ees7.edu.ar" },
      });

      const reg = await request(app)
        .post("/api/auth/register")
        .set({ Authorization: `Bearer ${tokenAdmin}` })
        .send({
          email: tledesma.email,
          contrasenia: "PasswordSegura2026!",
          roles: ["Docente"],
        });
      expect(reg.status).toBe(201);
      const usuarioId = reg.body.id as number;
      usuarioIdsCreados.push(usuarioId);
      expect(typeof usuarioId).toBe("number");

      // Segundo registro sobre el mismo personal debe fallar con 409
      const dup = await request(app)
        .post("/api/auth/register")
        .set({ Authorization: `Bearer ${tokenAdmin}` })
        .send({
          email: tledesma.email,
          contrasenia: "PasswordSegura2026!",
          roles: ["Docente"],
        });
      expect(dup.status).toBe(409);

      const tokenNuevo = await loginComo(tledesma.email, "PasswordSegura2026!");
      const meOk = await request(app)
        .get("/api/auth/yo")
        .set({ Authorization: `Bearer ${tokenNuevo}` });
      expect(meOk.status).toBe(200);

      // Desactivar usuario como Admin -> el token emitido previamente debe responder 401
      const desact = await request(app)
        .patch(`/api/usuarios/${usuarioId}`)
        .set({ Authorization: `Bearer ${tokenAdmin}` });
      expect(desact.status).toBe(200);
      expect(desact.body.activo).toBe(false);

      const meInactivo = await request(app)
        .get("/api/auth/yo")
        .set({ Authorization: `Bearer ${tokenNuevo}` });
      expect(meInactivo.status).toBe(401);
      expect(meInactivo.body).toEqual({ mensaje: "El usuario está inactivo" });
    });
  });
});
