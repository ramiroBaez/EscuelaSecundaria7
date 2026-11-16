import { describe, expect, it } from "vitest";
import { estudianteCreateSchema, estudianteUpdateSchema } from "./estudiante.validation";
import { contactoEmergenciaCreateSchema } from "./contactoEmergencia.validation";
import { domicilioCreateSchema } from "./domicilio.validation";
import { personalCreateSchema } from "./personal.validation";
import { usuarioUpdateSchema } from "./usuario.validation";
import { rolCreateSchema } from "./rol.validation";
import { permisoCreateSchema } from "./permiso.validation";

const contacto = {
  apellido: "Pérez",
  cuil: "20-12345678-9",
  dni: 12345678,
  email: "madre@mail.com",
  nombre: "Ana",
  telefono: "3510000000",
};

const estudiante = {
  activo: true,
  apellido: "Gómez",
  cuil: "20-45678901-2",
  dni: 45678901,
  email: "estudiante@mail.com",
  nombre: "Luis",
  telefono: "3511111111",
  folio: 1,
  libro: 1,
  estado: "Regular",
  fechaNacimiento: "2010-05-20",
  nacionalidad: "Argentina",
  edad: 15,
  domicilio: { calle: "San Martín", numero: 123 },
  contactosEmergencia: [contacto],
};

describe("estudianteCreateSchema", () => {
  it("acepta un estudiante completo con domicilio y un contacto", () => {
    expect(estudianteCreateSchema.safeParse(estudiante).success).toBe(true);
  });

  it("exige al menos un contacto de emergencia (multiplicidad 1..*)", () => {
    const r = estudianteCreateSchema.safeParse({ ...estudiante, contactosEmergencia: [] });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["contactosEmergencia"]);
      expect(r.error.issues[0].message).toBe("Debe cargar al menos un contacto de emergencia");
    }
  });

  it("exige el domicilio", () => {
    const { domicilio: _domicilio, ...sinDomicilio } = estudiante;
    expect(estudianteCreateSchema.safeParse(sinDomicilio).success).toBe(false);
  });

  it("valida los campos de cada contacto anidado", () => {
    const r = estudianteCreateSchema.safeParse({
      ...estudiante,
      contactosEmergencia: [{ ...contacto, email: "no-es-email" }],
    });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["contactosEmergencia", 0, "email"]);
    }
  });

  it("no toma el estado del cliente: es automático y se descarta", () => {
    const r = estudianteCreateSchema.safeParse({ ...estudiante, estado: "Egresado" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).not.toHaveProperty("estado");
  });

  it("rechaza una fecha de nacimiento mal formateada", () => {
    expect(estudianteCreateSchema.safeParse({ ...estudiante, fechaNacimiento: "20/05/2010" }).success).toBe(false);
  });

  it("acepta folio y libro en 0 pero no negativos", () => {
    expect(estudianteCreateSchema.safeParse({ ...estudiante, folio: 0, libro: 0 }).success).toBe(true);
    expect(estudianteCreateSchema.safeParse({ ...estudiante, folio: -1 }).success).toBe(false);
  });
});

describe("estudianteUpdateSchema", () => {
  it("acepta un body vacío", () => {
    expect(estudianteUpdateSchema.safeParse({}).success).toBe(true);
  });

  it("si se envía contactosEmergencia, sigue exigiendo al menos uno", () => {
    expect(estudianteUpdateSchema.safeParse({ contactosEmergencia: [] }).success).toBe(false);
  });
});

describe("contactoEmergenciaCreateSchema", () => {
  it("exige estudianteDni y activo (a diferencia del contacto anidado)", () => {
    expect(contactoEmergenciaCreateSchema.safeParse(contacto).success).toBe(false);
    expect(
      contactoEmergenciaCreateSchema.safeParse({ ...contacto, estudianteDni: 45678901, activo: true }).success,
    ).toBe(true);
  });
});

describe("domicilioCreateSchema", () => {
  it("rechaza número 0 y calle vacía", () => {
    expect(domicilioCreateSchema.safeParse({ calle: "San Martín", numero: 0 }).success).toBe(false);
    expect(domicilioCreateSchema.safeParse({ calle: " ", numero: 10 }).success).toBe(false);
  });
});

describe("personalCreateSchema", () => {
  const valido = {
    activo: true,
    apellido: "Díaz",
    cuil: "20-11111111-1",
    dni: 11111111,
    email: "adiaz@ees7.edu.ar",
    nombre: "Ana",
    telefono: "3512222222",
    fechaIngreso: "2020-03-01",
  };

  it("acepta un personal válido", () => {
    expect(personalCreateSchema.safeParse(valido).success).toBe(true);
  });

  it("rechaza fechaIngreso inválida y email inválido", () => {
    expect(personalCreateSchema.safeParse({ ...valido, fechaIngreso: "2020/03/01" }).success).toBe(false);
    expect(personalCreateSchema.safeParse({ ...valido, email: "x" }).success).toBe(false);
  });
});

describe("usuarioUpdateSchema", () => {
  it("exige contraseña de 8+ caracteres", () => {
    const r = usuarioUpdateSchema.safeParse({ contrasenia: "corta" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].message).toBe("La contraseña debe tener al menos 8 caracteres");
    }
  });

  it("no recorta la contraseña", () => {
    const r = usuarioUpdateSchema.safeParse({ contrasenia: "  Clave1234  " });
    expect(r.success && r.data.contrasenia).toBe("  Clave1234  ");
  });

  it("acepta activo, contraseña y rolIds", () => {
    expect(usuarioUpdateSchema.safeParse({ activo: true, contrasenia: "Clave1234", rolIds: [1, 2] }).success).toBe(true);
  });

  it("rechaza rolIds vacío", () => {
    expect(usuarioUpdateSchema.safeParse({ rolIds: [] }).success).toBe(false);
  });

  it("rechaza personalId: la relación Usuario-Personal no se cambia", () => {
    expect(usuarioUpdateSchema.safeParse({ personalId: 3 }).success).toBe(false);
  });
});

describe("rolCreateSchema", () => {
  it("rechaza un nombre vacío", () => {
    expect(rolCreateSchema.safeParse({ nombre: "" }).success).toBe(false);
  });
});

describe("permisoCreateSchema", () => {
  it.each(["p1", "p42", "p100"])("acepta el código %s", (codigo) => {
    expect(permisoCreateSchema.safeParse({ codigo, descripcion: "Ver cursos" }).success).toBe(true);
  });

  it.each(["P1", "p", "1", "p1a", "permiso1"])("rechaza el código %j", (codigo) => {
    const r = permisoCreateSchema.safeParse({ codigo, descripcion: "Ver cursos" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].message).toBe("El código debe tener el formato p1, p2, ...");
    }
  });
});
