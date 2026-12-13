// ⚠️ Este archivo pega contra la DB real (PostgreSQL + seed). No correr con `npm test`; usar `npm run test:db`.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";
import { prisma } from "../config/prisma";
import type { MailMessage } from "../types/mail.types";
import { crearMailWorker } from "../workers/mail.worker";
import * as cola from "./mailQueue.service";
import { mailService } from "./mail.service";
import { suprimir } from "./mailSuppression.service";
import { generadorDeReporte } from "./reporteArchivo.service";

const PREFIJO = "__test_db_envio_";
const email = (nombre: string) => `${PREFIJO}${nombre}@ejemplo.com`;

let dni = 0;
let idAjeno = 0;
let token = "";
const contactos: Record<string, number> = {};

const login = async (correo: string, contrasenia: string) =>
  (await request(app).post("/api/auth/login").send({ email: correo, contrasenia })).body.token as string;

const enviar = (cuerpo: object, sesion = token) =>
  request(app).post("/api/reportes/envios").set("authorization", `Bearer ${sesion}`).send(cuerpo);

async function limpiarCola() {
  await prisma.mailJob.deleteMany({ where: { to: { startsWith: PREFIJO } } });
  await prisma.envioReporte.deleteMany({ where: { estudianteDni: dni } });
}

describe("Envío de reportes a contactos de emergencia", () => {
  beforeAll(async () => {
    token = await login("adiaz@ees7.edu.ar", "adiaz2026");
    const [estudiante, otro] = await prisma.estudiante.findMany({ take: 2, orderBy: { id: "asc" } });
    dni = estudiante.dni;

    const crear = async (nombre: string, datos: { email: string; activo?: boolean; estudianteDni?: number }) => {
      const { id } = await prisma.contactoEmergencia.create({
        data: {
          nombre, apellido: PREFIJO, cuil: "20-1-1", dni: 1, telefono: "1", activo: true,
          estudianteDni: dni, ...datos,
        },
      });
      return id;
    };
    // Solo cuentan los contactos que crea el test.
    await prisma.contactoEmergencia.updateMany({ where: { estudianteDni: dni }, data: { activo: false } });
    contactos.madre = await crear("madre", { email: email("madre") });
    contactos.padre = await crear("padre", { email: email("padre") });
    contactos.sinEmail = await crear("sinEmail", { email: "" });
    contactos.malEmail = await crear("malEmail", { email: "no-es-un-email" });
    contactos.suprimido = await crear("suprimido", { email: email("suprimido") });
    contactos.inactivo = await crear("inactivo", { email: email("inactivo"), activo: false });
    idAjeno = await crear("ajeno", { email: email("ajeno"), estudianteDni: otro.dni });
    await suprimir({ email: email("suprimido"), reason: "HARD_BOUNCE" });
  });
  beforeEach(limpiarCola);
  afterAll(async () => {
    await limpiarCola();
    await prisma.mailSuppression.deleteMany({ where: { email: { startsWith: PREFIJO } } });
    await prisma.contactoEmergencia.deleteMany({ where: { apellido: PREFIJO } });
    await prisma.contactoEmergencia.updateMany({ where: { estudianteDni: dni }, data: { activo: true } });
    await prisma.$disconnect();
  });

  it("encola un job por contacto válido y explica los omitidos", async () => {
    const res = await enviar({ estudianteDni: dni, tipo: "boletin" });

    expect(res.status).toBe(202);
    expect(res.body.queued.map((q: { contactId: number }) => q.contactId)).toEqual([contactos.madre, contactos.padre]);
    expect(res.body.skipped.map((s: { contactId: number; motivo: string }) => [s.contactId, s.motivo])).toEqual([
      [contactos.sinEmail, "NO_EMAIL"],
      [contactos.malEmail, "INVALID_EMAIL"],
      [contactos.suprimido, "SUPPRESSED"],
    ]);

    const jobs = await prisma.mailJob.findMany({ where: { to: { startsWith: PREFIJO } }, orderBy: { id: "asc" } });
    expect(jobs.map((j) => j.to)).toEqual([email("madre"), email("padre")]);
    // El PDF no se guarda en la cola: solo cómo generarlo.
    expect(JSON.stringify(jobs[0].attachments)).toContain('"referencia"');
    expect(JSON.stringify(jobs[0].attachments)).not.toContain('"contenido"');

    const [envio] = await prisma.envioReporte.findMany({ where: { estudianteDni: dni }, include: { destinatarios: true } });
    expect(envio.destinatarios.map((d) => d.mailJobId)).toEqual(jobs.map((j) => j.id));
  });

  it("un doble clic no duplica, ni en secuencia ni en paralelo", async () => {
    const pedido = { estudianteDni: dni, tipo: "analitico", contactIds: [contactos.madre] };

    const [uno, dos] = await Promise.all([enviar(pedido), enviar(pedido)]);
    const tres = await enviar(pedido);

    expect(new Set([uno, dos, tres].map((r) => r.body.queued[0].jobId)).size).toBe(1);
    expect(tres.body.queued[0].repetido).toBe(true);
    expect(await prisma.mailJob.count({ where: { to: email("madre") } })).toBe(1);
  });

  it("valida la pertenencia de los contactos y el permiso", async () => {
    const ajeno = await enviar({ estudianteDni: dni, tipo: "boletin", contactIds: [contactos.madre, idAjeno] });
    expect(ajeno.status).toBe(400);
    expect(await prisma.mailJob.count({ where: { to: { startsWith: PREFIJO } } })).toBe(0);

    const preceptor = await login("cgomez@ees7.edu.ar", "cgomez2026");
    expect((await enviar({ estudianteDni: dni, tipo: "boletin" }, preceptor)).status).toBe(403);
  });

  it("el worker genera y adjunta el PDF, y una recuperación pasa antes que los reportes", async () => {
    await enviar({ estudianteDni: dni, tipo: "boletin" });
    await mailService.enqueue({ to: email("urgente"), subject: "Urgente", text: "x", priority: 10 });
    // Se ignoran los jobs que no son de este test.
    await prisma.mailJob.updateMany({
      where: { status: "PENDING", NOT: { to: { startsWith: PREFIJO } } },
      data: { nextAttemptAt: new Date(Date.now() + 86_400_000) },
    });

    const enviados: MailMessage[] = [];
    const worker = crearMailWorker({
      router: {
        despachar: async (mensaje) => {
          enviados.push(mensaje);
          return { tipo: "enviado", provider: "falso", externalMessageId: null };
        },
      },
      workerId: "test",
      tamanioLote: 10,
      intervaloMs: 1000,
      minutosBloqueo: 5,
      generadores: { reporte: generadorDeReporte },
    });
    await worker.ejecutarUnaVez();

    expect(enviados.map((m) => m.to)).toEqual([email("urgente"), email("madre"), email("padre")]);
    const [adjunto] = enviados[1].attachments!;
    expect(adjunto.filename).toMatch(/^Boletín-.*\.pdf$/);
    expect(adjunto.content.subarray(0, 5).toString()).toBe("%PDF-");
    expect(await cola.reclamarLote("otro", 10)).toEqual([]);
  });
});
