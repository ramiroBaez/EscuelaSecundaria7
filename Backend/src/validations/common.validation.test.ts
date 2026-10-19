import { describe, expect, it } from "vitest";
import { idParamSchema } from "./common.validation";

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
