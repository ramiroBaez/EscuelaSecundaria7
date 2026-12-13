-- CreateEnum
CREATE TYPE "MailJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'SUPPRESSED');

-- CreateEnum
CREATE TYPE "MailSuppressionReason" AS ENUM ('HARD_BOUNCE', 'SPAM_COMPLAINT', 'MANUAL');

-- CreateTable
CREATE TABLE "MailJob" (
    "id" SERIAL NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "html" TEXT,
    "text" TEXT,
    "status" "MailJobStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT,
    "providerKey" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL,
    "nextAttemptAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMPTZ(3),
    "lockedBy" TEXT,
    "providerUsed" TEXT,
    "externalMessageId" TEXT,
    "lastError" TEXT,
    "sentAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "MailJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MailProviderUsage" (
    "id" SERIAL NOT NULL,
    "provider" TEXT NOT NULL,
    "usageDateUtc" TEXT NOT NULL,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "exhaustedUntil" TIMESTAMPTZ(3),
    "degradedUntil" TIMESTAMPTZ(3),

    CONSTRAINT "MailProviderUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MailSuppression" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "reason" "MailSuppressionReason" NOT NULL,
    "sourceProvider" TEXT,
    "rawEvent" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MailSuppression_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MailJob_idempotencyKey_key" ON "MailJob"("idempotencyKey");

-- CreateIndex
CREATE INDEX "MailJob_status_nextAttemptAt_idx" ON "MailJob"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "MailJob_status_lockedAt_idx" ON "MailJob"("status", "lockedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MailProviderUsage_provider_usageDateUtc_key" ON "MailProviderUsage"("provider", "usageDateUtc");

-- CreateIndex
CREATE UNIQUE INDEX "MailSuppression_email_key" ON "MailSuppression"("email");
