// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
// Crea un trigger temporal: correrlo solo contra una base de pruebas.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";

let admin = "";
const creados: number[] = [];

const login = async (correo: string, contrasenia: string) =>
  (await request(app).post("/api/auth/login").send({ email: correo, contrasenia })).body.token as string;

/** Alta de un ciclo lectivo muy posterior a los del seed, para que sea siempre el último. */
async function crearCiclo(anio: number, extra: object = {}, sesion = admin) {
  const res = await request(app)
    .post("/api/ciclos-lectivos")
    .set("authorization", `Bearer ${sesion}`)
    .send({ fechaIni: `${anio}-03-01`, fechaFin: `${anio}-12-15`, actual: false, ...extra });
  if (res.status === 201) creados.push(res.body.id);
  return res;
}

const cursadasDe = (cicloLectivoId: number) =>
  prisma.cursada.findMany({ where: { cicloLectivoId }, include: { bloquesHorarios: true }, orderBy: { id: "asc" } });

/** Lo que tiene que coincidir entre una cursada y su copia. */
const forma = (cursadas: Awaited<ReturnType<typeof cursadasDe>>) =>
  cursadas
    .map((c) => ({
      cursoId: c.cursoId,
      materiaId: c.materiaId,
      aulaId: c.aulaId,
      tipo: c.tipo,
      horarios: c.bloquesHorarios.map((b) => `${b.dia} ${b.horaIni}-${b.horaFin}`).sort(),
    }))
    .sort((a, b) => a.cursoId - b.cursoId || a.materiaId - b.materiaId);

const historial = () =>
  Promise.all([
    prisma.inscripcion.count(),
    prisma.cargaNumerica.count(),
    prisma.cargaValorativa.count(),
    prisma.cargaIntensificacion.count(),
    prisma.asistenciaInstitucional.count(),
    prisma.matricula.count(),
    prisma.periodoCarga.count(),
    prisma.asignacionHoraria.count(),
  ]);

describe("Clonado de cursadas al crear un ciclo lectivo (con DB)", () => {
  let origen: number;

  beforeAll(async () => {
    admin = await login("adiaz@ees7.edu.ar", "adiaz2026");
    origen = (await prisma.cicloLectivo.findFirstOrThrow({ where: { actual: true } })).id;
  });

  afterAll(async () => {
    await prisma.bloqueHorario.deleteMany({ where: { cursada: { cicloLectivoId: { in: creados } } } });
    await prisma.cursada.deleteMany({ where: { cicloLectivoId: { in: creados } } });
    await prisma.cicloLectivo.deleteMany({ where: { id: { in: creados } } });
    await prisma.$disconnect();
  });

  it("sin la opción crea el ciclo vacío y responde como siempre", async () => {
    const res = await crearCiclo(2090);

    expect(res.status).toBe(201);
    expect(res.body).not.toHaveProperty("clonacion");
    expect(await cursadasDe(res.body.id)).toEqual([]);
  });

  it("con un origen sin cursadas crea el ciclo y lo informa", async () => {
    const vacio = creados[0];
    const res = await crearCiclo(2091, { copiarCursadasAnteriores: true });

    expect(res.status).toBe(201);
    expect(res.body.clonacion).toEqual({ cicloOrigenId: vacio, cursadasCreadas: 0, horariosCreados: 0, omitidas: [] });
  });

  it("copia las mismas cursadas y horarios sin tocar el origen ni el historial", async () => {
    const antes = await cursadasDe(origen);
    const historialAntes = await historial();

    const res = await crearCiclo(2092, { copiarCursadasAnteriores: true, cicloOrigenId: origen });

    expect(res.status).toBe(201);
    const nuevas = await cursadasDe(res.body.id);
    const horarios = antes.flatMap((c) => c.bloquesHorarios).length;
    expect(res.body.clonacion).toEqual({
      cicloOrigenId: origen,
      cursadasCreadas: antes.length,
      horariosCreados: horarios,
      omitidas: [],
    });
    expect(forma(nuevas)).toEqual(forma(antes));
    expect(nuevas.every((c) => c.cantidadClases === 0)).toBe(true);
    expect(await cursadasDe(origen)).toEqual(antes);
    expect(await historial()).toEqual(historialAntes);
    // Las copias nacen sin profesor y sin inscriptos.
    const ids = nuevas.map((c) => c.id);
    expect(await prisma.asignacionHoraria.count({ where: { bloquesHorarios: { some: { cursadaId: { in: ids } } } } })).toBe(0);
    expect(await prisma.inscripcion.count({ where: { cursadaId: { in: ids } } })).toBe(0);
  });

  it("omite las cursadas que hoy no se podrían dar de alta y dice por qué", async () => {
    const [primera, segunda] = await cursadasDe(origen);
    const total = (await cursadasDe(origen)).length;
    await prisma.materia.update({ where: { id: primera.materiaId }, data: { activo: false } });
    await prisma.aula.update({ where: { id: segunda.aulaId }, data: { habilitada: false } });

    try {
      const res = await crearCiclo(2093, { copiarCursadasAnteriores: true, cicloOrigenId: origen });
      const { cursadasCreadas, omitidas } = res.body.clonacion;

      expect(cursadasCreadas + omitidas.length).toBe(total);
      expect(omitidas.map((o: { motivo: string }) => o.motivo)).toEqual(
        expect.arrayContaining(["La materia está dada de baja", "El aula no está habilitada"]),
      );
      const copiadas = await cursadasDe(res.body.id);
      expect(copiadas.some((c) => c.materiaId === primera.materiaId || c.aulaId === segunda.aulaId)).toBe(false);
    } finally {
      await prisma.materia.update({ where: { id: primera.materiaId }, data: { activo: true } });
      await prisma.aula.update({ where: { id: segunda.aulaId }, data: { habilitada: true } });
    }
  });

  it("si falla la copia no queda el ciclo ni ninguna cursada", async () => {
    const contar = () => Promise.all([prisma.cicloLectivo.count(), prisma.cursada.count(), prisma.bloqueHorario.count()]);
    const antes = await contar();
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION fallar_bloque() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'falla forzada'; END; $$ LANGUAGE plpgsql`,
    );
    await prisma.$executeRawUnsafe(
      `CREATE TRIGGER fallar_bloque BEFORE INSERT ON "BloqueHorario" FOR EACH ROW EXECUTE FUNCTION fallar_bloque()`,
    );

    try {
      const res = await crearCiclo(2094, { copiarCursadasAnteriores: true, cicloOrigenId: origen });

      expect(res.status).toBe(500);
      expect(await contar()).toEqual(antes);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER fallar_bloque ON "BloqueHorario"`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION fallar_bloque()`);
    }
  });

  it("rechaza un origen inexistente, posterior o la falta de ciclo anterior, sin crear nada", async () => {
    const antes = await prisma.cicloLectivo.count();

    expect((await crearCiclo(2095, { copiarCursadasAnteriores: true, cicloOrigenId: 999999 })).status).toBe(404);
    expect((await crearCiclo(2000, { copiarCursadasAnteriores: true, cicloOrigenId: origen })).status).toBe(400);
    expect((await crearCiclo(2000, { copiarCursadasAnteriores: true })).status).toBe(400);
    expect(await prisma.cicloLectivo.count()).toBe(antes);
  });

  it("la conducción puede abrir el ciclo copiando y también cargar cursadas", async () => {
    const conduccion = await login("squiroga@ees7.edu.ar", "squiroga2026");
    const res = await crearCiclo(2096, { copiarCursadasAnteriores: true, cicloOrigenId: origen }, conduccion);
    expect(res.status).toBe(201);

    const [copia] = await cursadasDe(res.body.id);
    const editada = await request(app)
      .put(`/api/cursadas/${copia.id}`)
      .set("authorization", `Bearer ${conduccion}`)
      .send({ tipo: copia.tipo });
    expect(editada.status).toBe(200);
  });
});
