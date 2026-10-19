import { describe, expect, it } from "vitest";
import { cursoCreateSchema, cursoUpdateSchema } from "./curso.validation";
import { materiaCreateSchema, materiaQuerySchema } from "./materia.validation";
import { cursadaCreateSchema } from "./cursada.validation";
import { bloqueHorarioCreateSchema } from "./bloqueHorario.validation";
import { aulaCreateSchema } from "./aula.validation";
import { orientacionCreateSchema } from "./orientacion.validation";
import { cicloLectivoCreateSchema } from "./cicloLectivo.validation";

describe("cursoCreateSchema", () => {
  const valido = { nivel: 1, nombre: "A", turno: "Maniana", activo: true };

  it("acepta un curso válido; orientacionId es opcional", () => {
    expect(cursoCreateSchema.safeParse(valido).success).toBe(true);
    expect(cursoCreateSchema.safeParse({ ...valido, orientacionId: 2 }).success).toBe(true);
  });

  it.each([0, 7])("rechaza el nivel %i", (nivel) => {
    const r = cursoCreateSchema.safeParse({ ...valido, nivel });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["nivel"]);
  });

  it("rechaza un turno fuera del enum (la clave va sin tilde)", () => {
    const r = cursoCreateSchema.safeParse({ ...valido, turno: "Mañana" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("El turno no es válido");
  });

  it("rechaza un nombre vacío o solo espacios", () => {
    expect(cursoCreateSchema.safeParse({ ...valido, nombre: "   " }).success).toBe(false);
  });

  it("aplica trim al nombre", () => {
    const r = cursoCreateSchema.safeParse({ ...valido, nombre: "  B  " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.nombre).toBe("B");
  });

  it("el schema de update acepta un body vacío (parcial)", () => {
    expect(cursoUpdateSchema.safeParse({}).success).toBe(true);
  });

  it("el schema de update sigue validando los campos que llegan", () => {
    expect(cursoUpdateSchema.safeParse({ nivel: 9 }).success).toBe(false);
  });
});

describe("materiaCreateSchema", () => {
  it("rechaza un nivel fuera de 1..6", () => {
    const r = materiaCreateSchema.safeParse({ nombre: "Matemática", nivel: 7, activo: true });
    expect(r.success).toBe(false);
  });
});

describe("materiaQuerySchema (filtros del query string)", () => {
  it("convierte nivel y activo desde texto", () => {
    const r = materiaQuerySchema.safeParse({ nivel: "2", activo: "true" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toEqual({ nivel: 2, activo: true });
  });

  it("acepta una query sin filtros", () => {
    expect(materiaQuerySchema.safeParse({}).success).toBe(true);
  });

  it.each(["0", "7", "1.5"])("rechaza nivel=%s", (nivel) => {
    expect(materiaQuerySchema.safeParse({ nivel }).success).toBe(false);
  });
});

describe("cursadaCreateSchema", () => {
  const valida = {
    cantidadClases: 0,
    tipo: "Curricular",
    cursoId: 1,
    materiaId: 1,
    aulaId: 1,
    cicloLectivoId: 1,
  };

  it("acepta cantidadClases en 0 (el límite inferior)", () => {
    expect(cursadaCreateSchema.safeParse(valida).success).toBe(true);
  });

  it("rechaza cantidadClases negativa", () => {
    expect(cursadaCreateSchema.safeParse({ ...valida, cantidadClases: -1 }).success).toBe(false);
  });

  it("rechaza un tipo de cursada inexistente", () => {
    const r = cursadaCreateSchema.safeParse({ ...valida, tipo: "Optativa" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("El tipo de cursada no es válido");
  });

  it("rechaza ids de relación en 0", () => {
    expect(cursadaCreateSchema.safeParse({ ...valida, aulaId: 0 }).success).toBe(false);
  });
});

describe("bloqueHorarioCreateSchema", () => {
  const valido = { dia: "Lunes", horaIni: "07:30", horaFin: "08:10" };

  it("acepta un bloque válido; cursadaId es opcional", () => {
    expect(bloqueHorarioCreateSchema.safeParse(valido).success).toBe(true);
  });

  it("rechaza un día con tilde (el enum usa la clave sin tilde)", () => {
    expect(bloqueHorarioCreateSchema.safeParse({ ...valido, dia: "Miércoles" }).success).toBe(false);
  });

  it("rechaza el domingo: la semana escolar es de lunes a sábado", () => {
    expect(bloqueHorarioCreateSchema.safeParse({ ...valido, dia: "Domingo" }).success).toBe(false);
  });

  it("rechaza una hora con segundos", () => {
    expect(bloqueHorarioCreateSchema.safeParse({ ...valido, horaIni: "07:30:00" }).success).toBe(false);
  });
});

describe("aulaCreateSchema", () => {
  it("rechaza capacidad 0", () => {
    const r = aulaCreateSchema.safeParse({ nombre: "Aula 1", capacidad: 0, habilitada: true });
    expect(r.success).toBe(false);
  });
});

describe("orientacionCreateSchema", () => {
  it("activo es opcional (tiene default en la base)", () => {
    expect(orientacionCreateSchema.safeParse({ nombre: "Informática" }).success).toBe(true);
  });
});

describe("cicloLectivoCreateSchema", () => {
  it("rechaza fechas con formato inválido", () => {
    const r = cicloLectivoCreateSchema.safeParse({
      fechaIni: "01/03/2026",
      fechaFin: "2026-12-18",
      actual: true,
    });
    expect(r.success).toBe(false);
  });
});
