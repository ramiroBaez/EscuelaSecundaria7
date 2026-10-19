import { describe, expect, it } from "vitest";
import {
  emailSchema,
  fechaSchema,
  horaSchema,
  idParamSchema,
  nivelSchema,
} from "./common.validation";

describe("idParamSchema", () => {
  it("convierte el id de texto a número", () => {
    const r = idParamSchema.safeParse({ id: "42" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.id).toBe(42);
  });

  it.each(["0", "-1", "1.5", "abc"])("rechaza el id %j", (id) => {
    const r = idParamSchema.safeParse({ id });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["id"]);
  });
});

describe("nivelSchema", () => {
  it.each([1, 3, 6])("acepta el nivel %i", (n) => {
    expect(nivelSchema.safeParse(n).success).toBe(true);
  });

  it.each([0, 7, -1])("rechaza el nivel %i (fuera de 1..6)", (n) => {
    const r = nivelSchema.safeParse(n);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("El nivel debe ser entre 1 y 6");
  });

  it("rechaza un nivel decimal", () => {
    expect(nivelSchema.safeParse(2.5).success).toBe(false);
  });

  it("rechaza un nivel que llega como texto", () => {
    expect(nivelSchema.safeParse("2").success).toBe(false);
  });
});

describe("fechaSchema", () => {
  const schema = fechaSchema("La fecha de inicio");

  it("acepta el formato AAAA-MM-DD", () => {
    expect(schema.safeParse("2026-03-09").success).toBe(true);
  });

  it.each(["09/03/2026", "2026-3-9", "2026-13-01", "2026-02-30", ""])(
    "rechaza %j",
    (valor) => {
      const r = schema.safeParse(valor);
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues[0].message).toBe("La fecha de inicio debe tener el formato AAAA-MM-DD");
      }
    },
  );
});

describe("horaSchema", () => {
  const schema = horaSchema("La hora");

  it.each(["00:00", "07:30", "23:59"])("acepta %s", (valor) => {
    expect(schema.safeParse(valor).success).toBe(true);
  });

  it.each(["24:00", "7:30", "07:30:15", "07-30", ""])("rechaza %j", (valor) => {
    const r = schema.safeParse(valor);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("La hora debe tener el formato HH:mm");
  });
});

describe("emailSchema", () => {
  it("rechaza un email sin arroba con el mensaje del dominio", () => {
    const r = emailSchema.safeParse("adiaz.ees7.edu.ar");
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("El email no tiene un formato válido");
  });
});
