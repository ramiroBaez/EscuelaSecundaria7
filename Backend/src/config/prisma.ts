import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env";

// Se importa `env` (y no process.env directamente) para garantizar que dotenv
// ya cargó el archivo .env antes de leer la cadena de conexión.
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

// `omit` global: el hash de la contraseña (y cuándo se cambió) NUNCA sale en una consulta, ni siquiera
// por un `include: { usuario: true }` anidado en otro módulo. Solo el login lo
// pide, explícitamente, con `omit: { contrasenia: false }`.
export const prisma = new PrismaClient({
  adapter,
  omit: { usuario: { contrasenia: true, contraseniaCambiadaEn: true } },
});
