import { defineConfig, configDefaults } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    exclude: [...configDefaults.exclude, "**/*.db.test.ts"],
    env: {
      // Valores SOLO para tests: nunca los reales. JWT_SECRET exige ≥32 chars (env.ts).
      JWT_SECRET: "secreto-solo-para-tests-0123456789abcdef",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      FRONTEND_URL: "http://localhost:5173",
      BCRYPT_ROUNDS: "4",
    },
  },
});
