import { describe, expect, it } from "vitest";
import {
  asignacionHorariaCreateSchema,
  asignacionHorariaUpdateSchema,
} from "./asignacionHoraria.validation";
import { asistenciaInstitucionalCreateSchema } from "./asistenciaInstitucional.validation";
import { inscripcionCreateSchema, inscripcionUpdateSchema, notaFinalSchema } from "./inscripcion.validation";
import { matriculaCreateSchema } from "./matricula.validation";
import { mesasDeExamenCreateSchema } from "./mesasDeExamen.validation";
import { inscripcionMesaCreateSchema } from "./inscripcionMesa.validation";
import { periodoCargaCreateSchema } from "./periodoCarga.validation";
import { cargaNumericaCreateSchema } from "./cargaNumerica.validation";
import { cargaValorativaCreateSchema } from "./cargaValorativa.validation";
import { cargaIntensificacionCreateSchema } from "./cargaIntensificacion.validation";

describe("asignacionHorariaCreateSchema", () => {
  const valida = {
    personalId: 1,
    tipoCargo: "Profesor",
    situacionRevista: "Titular",
    fechaIni: "2026-03-01",
  };

  it("acepta una asignación vigente (sin fechaFin)", () => {
    expect(asignacionHorariaCreateSchema.safeParse(valida).success).toBe(true);
    expect(asignacionHorariaCreateSchema.safeParse({ ...valida, fechaFin: null }).success).toBe(true);
  });

  it("acepta fechaFin igual a fechaIni (mismo día)", () => {
    const r = asignacionHorariaCreateSchema.safeParse({ ...valida, fechaFin: "2026-03-01" });
    expect(r.success).toBe(true);
  });

  it("rechaza fechaFin anterior a fechaIni, con el error sobre fechaFin", () => {
    const r = asignacionHorariaCreateSchema.safeParse({ ...valida, fechaFin: "2026-02-28" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["fechaFin"]);
      expect(r.error.issues[0].message).toBe(
        "La fecha de fin no puede ser anterior a la fecha de inicio",
      );
    }
  });

  it("rechaza un tipo de cargo y una situación de revista inexistentes", () => {
    expect(asignacionHorariaCreateSchema.safeParse({ ...valida, tipoCargo: "Bedel" }).success).toBe(false);
    expect(asignacionHorariaCreateSchema.safeParse({ ...valida, situacionRevista: "Interino" }).success).toBe(false);
  });

  it("acepta las claves de enum sin espacios (TitularInterino, ServicioProvisorio)", () => {
    for (const situacionRevista of ["TitularInterino", "ServicioProvisorio"]) {
      expect(asignacionHorariaCreateSchema.safeParse({ ...valida, situacionRevista }).success).toBe(true);
    }
    expect(asignacionHorariaCreateSchema.safeParse({ ...valida, situacionRevista: "Titular Interino" }).success).toBe(false);
  });

  it("valida las listas de ids de bloques y cursos", () => {
    expect(
      asignacionHorariaCreateSchema.safeParse({ ...valida, bloqueHorarioIds: [1, 2], cursoIds: [3] }).success,
    ).toBe(true);
    expect(asignacionHorariaCreateSchema.safeParse({ ...valida, bloqueHorarioIds: [0] }).success).toBe(false);
    expect(asignacionHorariaCreateSchema.safeParse({ ...valida, cursoIds: "1" }).success).toBe(false);
  });
});

describe("asignacionHorariaUpdateSchema", () => {
  it("acepta un body vacío", () => {
    expect(asignacionHorariaUpdateSchema.safeParse({}).success).toBe(true);
  });

  it("controla el orden de fechas solo cuando llegan las dos", () => {
    expect(asignacionHorariaUpdateSchema.safeParse({ fechaFin: "2020-01-01" }).success).toBe(true);
    expect(
      asignacionHorariaUpdateSchema.safeParse({ fechaIni: "2026-03-01", fechaFin: "2026-01-01" }).success,
    ).toBe(false);
  });
});

describe("asistenciaInstitucionalCreateSchema", () => {
  const valida = { estudianteDni: 45678901, fecha: "2026-04-10", tipo: "MediaFalta", justificada: false };

  it("acepta los tres tipos de asistencia", () => {
    for (const tipo of ["AsistenciaCompleta", "FaltaCompleta", "MediaFalta"]) {
      expect(asistenciaInstitucionalCreateSchema.safeParse({ ...valida, tipo }).success).toBe(true);
    }
  });

  it("rechaza un tipo inexistente y justificada como texto", () => {
    expect(asistenciaInstitucionalCreateSchema.safeParse({ ...valida, tipo: "Tarde" }).success).toBe(false);
    expect(asistenciaInstitucionalCreateSchema.safeParse({ ...valida, justificada: "no" }).success).toBe(false);
  });
});

describe("inscripcionCreateSchema", () => {
  const valida = {
    estudianteDni: 45678901,
    cursadaId: 1,
    tipo: "Normal",
    fecha: "2026-03-10",
  };

  it("acepta una inscripción sin cursadaIntensificacionId", () => {
    expect(inscripcionCreateSchema.safeParse(valida).success).toBe(true);
  });

  it("rechaza un tipo fuera del enum", () => {
    expect(inscripcionCreateSchema.safeParse({ ...valida, tipo: "Libre" }).success).toBe(false);
  });

  it("no toma estado ni nota final del cliente: se descartan", () => {
    const r = inscripcionCreateSchema.safeParse({ ...valida, estado: "Aprobada", notaFinal: 10 });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).not.toHaveProperty("estado");
      expect(r.data).not.toHaveProperty("notaFinal");
    }
  });
});

describe("inscripcionUpdateSchema y notaFinalSchema", () => {
  it("el estado no se edita por PUT (schema estricto)", () => {
    expect(inscripcionUpdateSchema.safeParse({ estado: "Aprobada" }).success).toBe(false);
    expect(inscripcionUpdateSchema.safeParse({ fecha: "2026-03-10" }).success).toBe(true);
  });

  it("la nota final es un entero de 1 a 10 (null la borra) y no acepta estado", () => {
    expect(notaFinalSchema.safeParse({ notaFinal: 0 }).success).toBe(false);
    expect(notaFinalSchema.safeParse({ notaFinal: 11 }).success).toBe(false);
    expect(notaFinalSchema.safeParse({ notaFinal: 7.5 }).success).toBe(false);
    expect(notaFinalSchema.safeParse({ notaFinal: 1 }).success).toBe(true);
    expect(notaFinalSchema.safeParse({ notaFinal: null }).success).toBe(true);
    expect(notaFinalSchema.safeParse({ notaFinal: 7, estado: "Aprobada" }).success).toBe(false);
    expect(inscripcionUpdateSchema.safeParse({ notaFinal: 0 }).success).toBe(false);
  });
});

describe("matriculaCreateSchema", () => {
  it("rechaza fecha inválida", () => {
    const r = matriculaCreateSchema.safeParse({
      estudianteDni: 45678901,
      cursoId: 1,
      cicloLectivoId: 1,
      fecha: "mañana",
    });
    expect(r.success).toBe(false);
  });
});

describe("mesasDeExamenCreateSchema", () => {
  const valida = {
    materiaId: 1,
    personalId: 1,
    cicloLectivoId: 1,
    fecha: "2026-12-10",
    hora: "09:00",
    cupo: 20,
  };

  it("acepta una mesa válida", () => {
    expect(mesasDeExamenCreateSchema.safeParse(valida).success).toBe(true);
  });

  it("rechaza cupo 0 y hora con segundos", () => {
    expect(mesasDeExamenCreateSchema.safeParse({ ...valida, cupo: 0 }).success).toBe(false);
    expect(mesasDeExamenCreateSchema.safeParse({ ...valida, hora: "09:00:00" }).success).toBe(false);
  });
});

describe("inscripcionMesaCreateSchema", () => {
  const valida = { mesaId: 1, estudianteDni: 45678901, fechaInscripcion: "2026-11-20", asistio: false };

  it("acepta una inscripción sin nota", () => {
    expect(inscripcionMesaCreateSchema.safeParse(valida).success).toBe(true);
  });

  it("rechaza nota negativa y asistio como texto", () => {
    expect(inscripcionMesaCreateSchema.safeParse({ ...valida, nota: -2 }).success).toBe(false);
    expect(inscripcionMesaCreateSchema.safeParse({ ...valida, asistio: "si" }).success).toBe(false);
  });
});

describe("periodoCargaCreateSchema", () => {
  const valido = {
    descripcion: "Primer trimestre",
    fechaIni: "2026-03-01",
    fechaFin: "2026-05-31",
    tipo: "Numerica",
    cicloLectivoId: 1,
  };

  it("acepta los tres tipos de calificación", () => {
    for (const tipo of ["Numerica", "Valorativa", "Intensificacion"]) {
      expect(periodoCargaCreateSchema.safeParse({ ...valido, tipo }).success).toBe(true);
    }
  });

  it("rechaza un tipo con tilde", () => {
    expect(periodoCargaCreateSchema.safeParse({ ...valido, tipo: "Numérica" }).success).toBe(false);
  });
});

describe("cargas de calificaciones", () => {
  const base = { inscripcionId: 1, periodoCargaId: 1 };

  it("cargaNumerica: calificación decimal permitida, negativa no", () => {
    expect(cargaNumericaCreateSchema.safeParse({ ...base, calificacion: 7.5 }).success).toBe(true);
    expect(cargaNumericaCreateSchema.safeParse({ ...base, calificacion: -1 }).success).toBe(false);
  });

  it("cargaNumerica: calificación e inasistencias son opcionales; inasistencias es entero", () => {
    expect(cargaNumericaCreateSchema.safeParse(base).success).toBe(true);
    expect(cargaNumericaCreateSchema.safeParse({ ...base, inasistencias: 1.5 }).success).toBe(false);
  });

  it.each(["TEA", "TEP", "TED"])("cargaValorativa: acepta %s", (calificacion) => {
    expect(cargaValorativaCreateSchema.safeParse({ ...base, calificacion }).success).toBe(true);
  });

  it("cargaValorativa: rechaza una calificación numérica", () => {
    const r = cargaValorativaCreateSchema.safeParse({ ...base, calificacion: "7" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("La calificación valorativa no es válida");
  });

  it("cargaIntensificacion: la calificación final es entera y obligatoria", () => {
    expect(cargaIntensificacionCreateSchema.safeParse({ ...base, calificacionFinal: 6 }).success).toBe(true);
    expect(cargaIntensificacionCreateSchema.safeParse(base).success).toBe(false);
    expect(cargaIntensificacionCreateSchema.safeParse({ ...base, calificacionFinal: 6.5 }).success).toBe(false);
  });
});
