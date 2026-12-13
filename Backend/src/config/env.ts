import "dotenv/config";
import { z } from "zod";

export const PROVEEDORES_DE_CORREO = ["brevo", "resend", "mailpit"] as const;
export type NombreProveedor = (typeof PROVEEDORES_DE_CORREO)[number];

/** Entero positivo leído del entorno, con valor por defecto. */
const enteroPositivo = (nombre: string, porDefecto: number) =>
  z.coerce
    .number(`${nombre} debe ser un número`)
    .int(`${nombre} debe ser un número entero`)
    .positive(`${nombre} debe ser un número positivo`)
    .default(porDefecto);

/** Booleano leído del entorno (`true`/`false`, `1`/`0`), con valor por defecto. */
const booleano = (nombre: string, porDefecto: boolean) =>
  z.stringbool(`${nombre} debe ser true o false`).default(porDefecto);

/** "brevo, resend" → ["brevo", "resend"]. Vacío = el módulo de correo no despacha. */
const ordenDeProveedores = z
  .string()
  .default("")
  .transform((texto) =>
    texto
      .split(",")
      .map((nombre) => nombre.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(
    z
      .array(z.enum(PROVEEDORES_DE_CORREO, "MAIL_PROVIDERS_ORDER solo admite brevo, resend o mailpit"))
      .refine((lista) => new Set(lista).size === lista.length, "MAIL_PROVIDERS_ORDER repite un proveedor"),
  );

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"], "NODE_ENV debe ser development, test o production")
    .default("development"),
  DATABASE_URL: z
    .string("DATABASE_URL debe ser texto")
    .min(1, "DATABASE_URL es obligatoria"),
  JWT_SECRET: z
    .string("JWT_SECRET debe ser texto")
    .min(32, "JWT_SECRET debe tener al menos 32 caracteres"),
  JWT_EXPIRES_IN: z.string("JWT_EXPIRES_IN debe ser texto").default("1d"),
  BCRYPT_ROUNDS: z.coerce
    .number("BCRYPT_ROUNDS debe ser un número")
    .int("BCRYPT_ROUNDS debe ser un número entero")
    .min(4, "BCRYPT_ROUNDS mínimo 4")
    .max(15, "BCRYPT_ROUNDS máximo 15")
    .default(10),
  PORT: z.coerce
    .number("PORT debe ser un número")
    .int("PORT debe ser un número entero")
    .positive("PORT debe ser un número positivo")
    .default(3000),
  // Orígenes permitidos (separados por coma). El primero se usa para los enlaces de los correos.
  FRONTEND_URL: z
    .string("FRONTEND_URL debe ser texto")
    .min(1, "FRONTEND_URL es obligatoria")
    .refine(
      (valor) => valor.split(",").every((url) => z.url().safeParse(url.trim()).success),
      "FRONTEND_URL debe ser una URL (o varias separadas por coma)",
    ),
  PASSWORD_RESET_TTL_MINUTES: enteroPositivo("PASSWORD_RESET_TTL_MINUTES", 30),
  MAIL_MAX_ATTACHMENT_BYTES: enteroPositivo("MAIL_MAX_ATTACHMENT_BYTES", 5 * 1024 * 1024),

  // --- Correo ---
  MAIL_PROVIDERS_ORDER: ordenDeProveedores,
  MAIL_FROM_EMAIL: z
    .union([z.literal(""), z.email()], "MAIL_FROM_EMAIL no tiene un formato válido")
    .default(""),
  MAIL_FROM_NAME: z.string().default("EES N°7"),
  MAIL_BREVO_API_KEY: z.string().default(""),
  MAIL_BREVO_DAILY_LIMIT: enteroPositivo("MAIL_BREVO_DAILY_LIMIT", 285),
  MAIL_BREVO_WEBHOOK_TOKEN: z.string().default(""),
  MAIL_RESEND_API_KEY: z.string().default(""),
  MAIL_RESEND_DAILY_LIMIT: enteroPositivo("MAIL_RESEND_DAILY_LIMIT", 95),
  MAIL_RESEND_WEBHOOK_SECRET: z.string().default(""),
  MAIL_SMTP_HOST: z.string().default("localhost"),
  MAIL_SMTP_PORT: enteroPositivo("MAIL_SMTP_PORT", 1025),
  MAIL_MAILPIT_DAILY_LIMIT: enteroPositivo("MAIL_MAILPIT_DAILY_LIMIT", 1000),
  MAIL_ALLOW_MAILPIT: booleano("MAIL_ALLOW_MAILPIT", false),
  MAIL_TIMEOUT_MS: enteroPositivo("MAIL_TIMEOUT_MS", 10_000),
  MAIL_WORKER_ENABLED: booleano("MAIL_WORKER_ENABLED", true),
  MAIL_WORKER_INTERVAL_MS: enteroPositivo("MAIL_WORKER_INTERVAL_MS", 5_000),
  MAIL_BATCH_SIZE: enteroPositivo("MAIL_BATCH_SIZE", 10),
  MAIL_MAX_ATTEMPTS: enteroPositivo("MAIL_MAX_ATTEMPTS", 6),
  MAIL_LOCK_TIMEOUT_MINUTES: enteroPositivo("MAIL_LOCK_TIMEOUT_MINUTES", 5),
  MAIL_DEGRADED_MINUTES: enteroPositivo("MAIL_DEGRADED_MINUTES", 15),
  MAIL_RESCHEDULE_FALLBACK_MINUTES: enteroPositivo("MAIL_RESCHEDULE_FALLBACK_MINUTES", 15),
}).superRefine((valores, ctx) => {
  // Las credenciales solo se exigen para los proveedores que se van a usar.
  const exigir = (variable: "MAIL_FROM_EMAIL" | "MAIL_BREVO_API_KEY" | "MAIL_RESEND_API_KEY") => {
    if (!valores[variable]) {
      ctx.addIssue({ code: "custom", path: [variable], message: `${variable} es obligatoria` });
    }
  };

  if (valores.MAIL_PROVIDERS_ORDER.length > 0) exigir("MAIL_FROM_EMAIL");
  if (valores.MAIL_PROVIDERS_ORDER.includes("brevo")) exigir("MAIL_BREVO_API_KEY");
  if (valores.MAIL_PROVIDERS_ORDER.includes("resend")) exigir("MAIL_RESEND_API_KEY");

  if (
    valores.NODE_ENV === "production" &&
    valores.MAIL_PROVIDERS_ORDER.includes("mailpit") &&
    !valores.MAIL_ALLOW_MAILPIT
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["MAIL_PROVIDERS_ORDER"],
      message: "mailpit no se permite en producción (salvo MAIL_ALLOW_MAILPIT=true)",
    });
  }
});

const resultado = envSchema.safeParse(process.env);

if (!resultado.success) {
  console.error("Variables de entorno inválidas:");
  for (const issue of resultado.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = resultado.data;
