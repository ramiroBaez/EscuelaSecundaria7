import { describe, expect, it } from "vitest";
import { ESPERAS_MS, esperaDeReintento } from "./mailBackoff";

describe("esperaDeReintento", () => {
  it("crece: 30 s, 2 min, 10 min, 30 min, 2 h", () => {
    const sinVariacion = () => 0.5;

    expect([1, 2, 3, 4, 5].map((n) => esperaDeReintento(n, sinVariacion))).toEqual(ESPERAS_MS);
    expect(esperaDeReintento(20, sinVariacion)).toBe(7_200_000);
  });

  it("varía como mucho ±20 %", () => {
    expect(esperaDeReintento(1, () => 0)).toBe(24_000);
    expect(esperaDeReintento(1, () => 1)).toBe(36_000);
  });
});
