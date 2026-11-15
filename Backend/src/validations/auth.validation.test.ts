import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth.validation";

describe("loginSchema", () => {
  it("acepta email y contraseña", () => {
    const r = loginSchema.safeParse({ email: "adiaz@ees7.edu.ar", contrasenia: "x" });
    expect(r.success).toBe(true);
  });

  it("rechaza un email mal formado", () => {
    const r = loginSchema.safeParse({ email: "no-es-email", contrasenia: "x" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["email"]);
      expect(r.error.issues[0].message).toBe("El email no tiene un formato válido");
    }
  });

  it("rechaza una contraseña vacía", () => {
    const r = loginSchema.safeParse({ email: "adiaz@ees7.edu.ar", contrasenia: "" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["contrasenia"]);
      expect(r.error.issues[0].message).toBe("La contraseña es obligatoria");
    }
  });

  it("no exige longitud mínima en el login (solo al crear la contraseña)", () => {
    const r = loginSchema.safeParse({ email: "adiaz@ees7.edu.ar", contrasenia: "a" });
    expect(r.success).toBe(true);
  });
});

describe("registerSchema", () => {
  const base = { email: "nuevo@ees7.edu.ar", contrasenia: "Clave1234", roles: ["Docente"] };

  it("rechaza una contraseña de menos de 8 caracteres", () => {
    const r = registerSchema.safeParse({ ...base, contrasenia: "corta" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["contrasenia"]);
      expect(r.error.issues[0].message).toBe("La contraseña debe tener al menos 8 caracteres");
    }
  });

  it("cuenta la longitud después del trim", () => {
    const r = registerSchema.safeParse({ ...base, contrasenia: "  abc  " });
    expect(r.success).toBe(false);
  });

  it("rechaza una lista de roles vacía", () => {
    const r = registerSchema.safeParse({ ...base, roles: [] });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].path).toEqual(["roles"]);
      expect(r.error.issues[0].message).toBe("Debe indicar al menos un rol");
    }
  });

  it("acepta un alta válida: aplica trim a los roles pero no a la contraseña", () => {
    const r = registerSchema.safeParse({
      ...base,
      contrasenia: "  Clave1234  ",
      roles: ["  Docente "],
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.contrasenia).toBe("  Clave1234  ");
      expect(r.data.roles).toEqual(["Docente"]);
    }
  });
});
