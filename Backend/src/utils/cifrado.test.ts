import { describe, expect, it } from "vitest";
import { cifrar, descifrar } from "./cifrado";

describe("cifrado del cuerpo de los correos", () => {
  it("va y vuelve sin dejar el texto a la vista", () => {
    const texto = "Enlace: http://x/restablecer#token=abc123 ¿Sí?";
    const cifrado = cifrar(texto);

    expect(cifrado).not.toContain("abc123");
    expect(cifrar(texto)).not.toBe(cifrado);
    expect(descifrar(cifrado)).toBe(texto);
  });

  it("rechaza un valor alterado", () => {
    const [iv, etiqueta] = cifrar("hola").split(".");

    expect(() => descifrar([iv, etiqueta, Buffer.from("otro").toString("base64")].join("."))).toThrow();
  });
});
