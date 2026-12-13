import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

// Los tests con DB corren desde el host: el host `db` del compose pasa a `localhost`.
const env = loadEnv("test", process.cwd(), "");
const urlLocal = (env.DATABASE_URL ?? "").replace("@db:", "@localhost:");

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.db.test.ts"],
    // Los tests con DB comparten la misma base: correrlos en serie.
    fileParallelism: false,
    env: {
      JWT_SECRET: "secreto-solo-para-tests-0123456789abcdef",
      DATABASE_URL: urlLocal,
      FRONTEND_URL: "http://localhost:5173",
      NODE_ENV: "test",
      MAIL_PROVIDERS_ORDER: "",
    },
  },
});
