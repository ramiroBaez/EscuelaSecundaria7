// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";

const sesiones: Record<string, string> = {};
const personas: number[] = [];
const cursos: number[] = [];
const cursadas: number[] = [];
const sello = Date.now() % 1_000_000;

const login = async (correo: string, contrasenia: string) =>
  (await request(app).post("/api/auth/login").send({ email: correo, contrasenia })).body.token as string;

const api = (metodo: "get" | "post" | "put" | "delete", ruta: string, sesion = sesiones.admin) =>
  request(app)[metodo](`/api/${ruta}`).set("authorization", `Bearer ${sesion}`);

/** Los ids que devuelve un listado "mis-*", ordenados. */
async function ids(ruta: string, sesion: string): Promise<number[]> {
  const res = await api("get", ruta, sesion);
  expect(res.status).toBe(200);
  return (res.body as { id: number }[]).map((fila) => fila.id).sort((a, b) => a - b);
}

/** Alta de personal con su cuenta, por el endpoint real. Devuelve su id y su sesión. */
async function altaDePersonal(clave: string, rol: "Docente" | "Preceptor") {
  const { id: rolId } = await prisma.rol.findUniqueOrThrow({ where: { nombre: rol } });
  const email = `${clave}.${sello}@prueba.ees7.edu.ar`;
  const res = await api("post", "personal").send({
    activo: true,
    apellido: `Prueba ${clave}`,
    nombre: "Mis Recursos",
    email,
    dni: 90_000_000 + sello + personas.length,
    cuil: `20-${90_000_000 + sello + personas.length}-0`,
    telefono: "2210000000",
    fechaIngreso: "2020-03-01",
    usuario: { contrasenia: "Clave-de-prueba-2026", rolIds: [rolId] },
  });
  expect(res.status).toBe(201);
  personas.push(res.body.id);
  sesiones[clave] = await login(email, "Clave-de-prueba-2026");
  return res.body.id as number;
}

type Cargo = { tipoCargo: "Profesor" | "Preceptor"; bloques?: number[]; cursoIds?: number[]; fechaIni?: string; fechaFin?: string };

/** Reemplaza las asignaciones de una persona por el mismo endpoint que usa la pantalla. */
async function asignar(personalId: number, cargos: Cargo[]) {
  const res = await api("put", `personal/${personalId}/asignaciones`).send({
    asignaciones: cargos.map((cargo) => ({
      tipoCargo: cargo.tipoCargo,
      situacionRevista: "Titular",
      fechaIni: cargo.fechaIni ?? "2020-03-01",
      fechaFin: cargo.fechaFin ?? null,
      bloqueHorarioIds: cargo.bloques ?? [],
      cursoIds: cargo.cursoIds ?? [],
    })),
  });
  expect(res.status).toBe(200);
}

async function nuevoCurso(nombre: string) {
  const curso = await prisma.curso.create({ data: { nivel: 6, nombre: `${nombre}${sello}`, turno: "Maniana", activo: true } });
  cursos.push(curso.id);
  return curso.id;
}

const nuevoBloque = async (cursadaId: number, horaIni = "08:00") => {
  const res = await api("post", "bloques-horarios").send({ cursadaId, dia: "Lunes", horaIni, horaFin: "23:00" });
  expect(res.status).toBe(201);
  return res.body.id as number;
};

async function nuevaCursada(cursoId: number, cicloLectivoId: number) {
  const materia = await prisma.materia.findFirstOrThrow();
  const aula = await prisma.aula.findFirstOrThrow();
  const cursada = await prisma.cursada.create({
    data: { cursoId, cicloLectivoId, materiaId: materia.id, aulaId: aula.id, tipo: "Curricular", cantidadClases: 0 },
  });
  cursadas.push(cursada.id);
  return { id: cursada.id, bloque: await nuevoBloque(cursada.id) };
}

describe("Mis Cursadas y Mis Cursos (con DB)", () => {
  let actual: number;
  let anterior: number;
  let cursoA: number;
  let cursoB: number;
  let deA: { id: number; bloque: number };
  let deB: { id: number; bloque: number };
  let vieja: { id: number; bloque: number };
  let profesorA: number;
  let profesorB: number;

  beforeAll(async () => {
    sesiones.admin = await login("adiaz@ees7.edu.ar", "adiaz2026");
    actual = (await prisma.cicloLectivo.findFirstOrThrow({ where: { actual: true } })).id;
    anterior = (await prisma.cicloLectivo.findFirstOrThrow({ where: { actual: false } })).id;
    cursoA = await nuevoCurso("A");
    cursoB = await nuevoCurso("B");
    deA = await nuevaCursada(cursoA, actual);
    deB = await nuevaCursada(cursoB, actual);
    vieja = await nuevaCursada(cursoB, anterior);
    profesorA = await altaDePersonal("profesorA", "Docente");
    profesorB = await altaDePersonal("profesorB", "Docente");
    await asignar(profesorA, [{ tipoCargo: "Profesor", bloques: [deA.bloque, vieja.bloque] }]);
    await asignar(profesorB, [{ tipoCargo: "Profesor", bloques: [deB.bloque] }]);
    const preceptorA = await altaDePersonal("preceptorA", "Preceptor");
    const preceptorB = await altaDePersonal("preceptorB", "Preceptor");
    await asignar(preceptorA, [{ tipoCargo: "Preceptor", cursoIds: [cursoA] }]);
    await asignar(preceptorB, [{ tipoCargo: "Preceptor", cursoIds: [cursoB] }]);
  });

  afterAll(async () => {
    await prisma.asignacionHoraria.deleteMany({ where: { personalId: { in: personas } } });
    await prisma.bloqueHorario.deleteMany({ where: { cursadaId: { in: cursadas } } });
    await prisma.cursada.deleteMany({ where: { id: { in: cursadas } } });
    await prisma.curso.deleteMany({ where: { id: { in: cursos } } });
    await prisma.usuario.deleteMany({ where: { personalId: { in: personas } } });
    await prisma.personal.deleteMany({ where: { id: { in: personas } } });
    await prisma.$disconnect();
  });

  it("cada profesor recibe exactamente sus cursadas del ciclo", async () => {
    expect(await ids("cursadas/mias", sesiones.profesorA)).toEqual([deA.id]);
    expect(await ids("cursadas/mias", sesiones.profesorB)).toEqual([deB.id]);
    expect(await ids(`cursadas/mias?cicloLectivoId=${anterior}`, sesiones.profesorA)).toEqual([vieja.id]);
  });

  it("cada profesor y preceptor recibe exactamente sus cursos", async () => {
    // La cursada del ciclo anterior (curso B) no agrega el curso B al profesor A.
    expect(await ids("cursos/mios", sesiones.profesorA)).toEqual([cursoA]);
    expect(await ids(`cursos/mios?cicloLectivoId=${anterior}`, sesiones.profesorA)).toEqual([cursoB]);
    expect(await ids("cursos/mios", sesiones.preceptorA)).toEqual([cursoA]);
    expect(await ids("cursos/mios", sesiones.preceptorB)).toEqual([cursoB]);
  });

  it("no acepta que el cliente elija la persona", async () => {
    expect((await api("get", `cursadas/mias?profesorId=${profesorB}`, sesiones.profesorA)).status).toBe(400);
    expect((await api("get", `cursos/mios?personalId=${profesorB}`, sesiones.profesorA)).status).toBe(400);
  });

  it("rechaza a quien no corresponde y deja al Administrador ver todo", async () => {
    const conduccion = await login("squiroga@ees7.edu.ar", "squiroga2026");

    expect((await api("get", "cursadas/mias", conduccion)).status).toBe(403);
    expect((await api("get", "cursos/mios", conduccion)).status).toBe(403);
    expect((await api("get", "cursadas/mias", sesiones.preceptorA)).status).toBe(403);
    expect((await request(app).get("/api/cursadas/mias")).status).toBe(401);
    expect(await ids("cursadas/mias", sesiones.admin)).toHaveLength(
      await prisma.cursada.count({ where: { cicloLectivoId: actual } }),
    );
    expect(await ids("cursos/mios", sesiones.admin)).toHaveLength(await prisma.curso.count({ where: { activo: true } }));
  });

  it("refleja enseguida cada cambio de asignación", async () => {
    const profesor = await altaDePersonal("nuevo", "Docente");
    const ver = () => ids("cursadas/mias", sesiones.nuevo);
    expect(await ver()).toEqual([]);
    expect(await ids("cursos/mios", sesiones.nuevo)).toEqual([]);

    await asignar(profesor, [{ tipoCargo: "Profesor", bloques: [deA.bloque] }]);
    expect(await ver()).toEqual([deA.id]);

    await asignar(profesor, [{ tipoCargo: "Profesor", bloques: [deA.bloque], fechaFin: "2020-12-31" }]);
    expect(await ver()).toEqual([]);

    await asignar(profesor, [{ tipoCargo: "Profesor", bloques: [deA.bloque], fechaIni: "2099-03-01" }]);
    expect(await ver()).toEqual([]);

    await asignar(profesor, []);
    expect(await ver()).toEqual([]);
  });

  it("al sumar un cargo agrega el rol, y cada listado sigue siendo independiente", async () => {
    await asignar(profesorB, [
      { tipoCargo: "Profesor", bloques: [deB.bloque] },
      { tipoCargo: "Preceptor", cursoIds: [await nuevoCurso("C")] },
    ]);
    const cuenta = await prisma.usuario.findUniqueOrThrow({ where: { personalId: profesorB }, include: { roles: true } });

    expect(cuenta.roles.map((rol) => rol.nombre).sort()).toEqual(["Docente", "Preceptor"]);
    expect(await ids("cursos/mios", sesiones.profesorB)).toEqual([cursoB, cursos.at(-1)]);
    expect(await ids("cursadas/mias", sesiones.profesorB)).toEqual([deB.id]);
  });

  it("cambiar el horario de una cursada no le quita la cursada al profesor", async () => {
    await nuevoBloque(deA.id, "09:00");
    expect((await api("delete", `bloques-horarios/${deA.bloque}`)).status).toBe(200);

    expect(await ids("cursadas/mias", sesiones.profesorA)).toEqual([deA.id]);
  });

  it("no lista los cursos dados de baja", async () => {
    await prisma.curso.update({ where: { id: cursoA }, data: { activo: false } });

    expect(await ids("cursos/mios", sesiones.preceptorA)).toEqual([]);
  });
});
