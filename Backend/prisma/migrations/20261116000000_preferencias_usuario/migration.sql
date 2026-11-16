-- CreateEnum
CREATE TYPE "TamanioTexto" AS ENUM ('normal', 'grande', 'extra-grande');

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "tamanioTexto" "TamanioTexto" NOT NULL DEFAULT 'normal',
ADD COLUMN     "temaOscuro" BOOLEAN NOT NULL DEFAULT false;
