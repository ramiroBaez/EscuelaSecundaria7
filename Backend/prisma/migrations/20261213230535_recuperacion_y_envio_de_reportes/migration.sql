-- DropIndex
DROP INDEX "MailJob_status_nextAttemptAt_idx";

-- AlterTable
ALTER TABLE "MailJob" ADD COLUMN     "attachments" JSONB,
ADD COLUMN     "expiresAt" TIMESTAMPTZ(3),
ADD COLUMN     "priority" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sensitive" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "contraseniaCambiadaEn" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" SERIAL NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnvioReporte" (
    "id" SERIAL NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "estudianteDni" INTEGER NOT NULL,
    "tipoReporte" TEXT NOT NULL,
    "cicloLectivoId" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnvioReporte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EnvioReporteDestinatario" (
    "id" SERIAL NOT NULL,
    "envioId" INTEGER NOT NULL,
    "contactoId" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "mailJobId" INTEGER NOT NULL,

    CONSTRAINT "EnvioReporteDestinatario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_usuarioId_createdAt_idx" ON "PasswordResetToken"("usuarioId", "createdAt");

-- CreateIndex
CREATE INDEX "EnvioReporte_estudianteDni_createdAt_idx" ON "EnvioReporte"("estudianteDni", "createdAt");

-- CreateIndex
CREATE INDEX "EnvioReporteDestinatario_envioId_idx" ON "EnvioReporteDestinatario"("envioId");

-- CreateIndex
CREATE INDEX "MailJob_status_priority_nextAttemptAt_idx" ON "MailJob"("status", "priority", "nextAttemptAt");

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EnvioReporteDestinatario" ADD CONSTRAINT "EnvioReporteDestinatario_envioId_fkey" FOREIGN KEY ("envioId") REFERENCES "EnvioReporte"("id") ON DELETE CASCADE ON UPDATE CASCADE;
