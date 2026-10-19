-- Alinea el modelo con el diagrama de clases (EA):
--   - Cobertura: asignacionHorariaCubiertaId -> titularId (se conservan los datos).
--   - AsignacionHoraria.fechaFin pasa a ser opcional ('' -> NULL).
--   - AsignacionHoraria.materiaId se elimina: la materia del Profesor se deduce
--     de la Cursada de sus bloques horarios.
--   - Domicilio: lo comparten varios estudiantes (FK Estudiante.domicilioId).
--   - Matricula se asocia a un CicloLectivo (una por estudiante y ciclo).
--   - Aula.activo -> habilitada y CicloLectivo.activo -> actual (atributos de dominio).
--   - Materia.curricular se elimina (el tipo vive en Cursada.tipo).
--   - Se elimina la tabla Persona (clase abstracta en el dominio).

-- ─── AsignacionHoraria ──────────────────────────────────────────────────────
ALTER TABLE "AsignacionHoraria" DROP CONSTRAINT "AsignacionHoraria_asignacionHorariaCubiertaId_fkey";
ALTER TABLE "AsignacionHoraria" DROP CONSTRAINT "AsignacionHoraria_materiaId_fkey";
DROP INDEX "AsignacionHoraria_asignacionHorariaCubiertaId_idx";
DROP INDEX "AsignacionHoraria_materiaId_idx";

ALTER TABLE "AsignacionHoraria" RENAME COLUMN "asignacionHorariaCubiertaId" TO "titularId";
ALTER TABLE "AsignacionHoraria" DROP COLUMN "materiaId";
ALTER TABLE "AsignacionHoraria" ALTER COLUMN "fechaFin" DROP NOT NULL;
UPDATE "AsignacionHoraria" SET "fechaFin" = NULL WHERE "fechaFin" = '';

CREATE INDEX "AsignacionHoraria_titularId_idx" ON "AsignacionHoraria"("titularId");
ALTER TABLE "AsignacionHoraria" ADD CONSTRAINT "AsignacionHoraria_titularId_fkey" FOREIGN KEY ("titularId") REFERENCES "AsignacionHoraria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Domicilio compartido ───────────────────────────────────────────────────
ALTER TABLE "Estudiante" ADD COLUMN "domicilioId" INTEGER;

-- Cada estudiante toma el primero de sus domicilios actuales.
UPDATE "Estudiante" e
SET "domicilioId" = (
  SELECT MIN(d."id") FROM "Domicilio" d WHERE d."estudianteDni" = e."dni"
);

ALTER TABLE "Domicilio" DROP CONSTRAINT "Domicilio_estudianteDni_fkey";
DROP INDEX "Domicilio_estudianteDni_idx";
ALTER TABLE "Domicilio" DROP COLUMN "estudianteDni";

-- Domicilios secundarios que ya no referencia ningún estudiante.
DELETE FROM "Domicilio" d
WHERE NOT EXISTS (SELECT 1 FROM "Estudiante" e WHERE e."domicilioId" = d."id");

-- Estudiantes sin domicilio cargado: se les crea uno a completar.
DO $$
DECLARE
  est RECORD;
  nuevo_id INTEGER;
BEGIN
  FOR est IN SELECT "id" FROM "Estudiante" WHERE "domicilioId" IS NULL LOOP
    INSERT INTO "Domicilio" ("calle", "numero")
    VALUES ('Sin informar', 0)
    RETURNING "id" INTO nuevo_id;
    UPDATE "Estudiante" SET "domicilioId" = nuevo_id WHERE "id" = est."id";
  END LOOP;
END $$;

ALTER TABLE "Estudiante" ALTER COLUMN "domicilioId" SET NOT NULL;

CREATE INDEX "Estudiante_domicilioId_idx" ON "Estudiante"("domicilioId");
ALTER TABLE "Estudiante" ADD CONSTRAINT "Estudiante_domicilioId_fkey" FOREIGN KEY ("domicilioId") REFERENCES "Domicilio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Matricula -> CicloLectivo ──────────────────────────────────────────────
ALTER TABLE "Matricula" ADD COLUMN "cicloLectivoId" INTEGER;

-- Ciclo cuyo rango contiene la fecha de matrícula; si no hay, el último que
-- empezó antes; si tampoco, el primero cargado. (Las fechas son 'YYYY-MM-DD'.)
UPDATE "Matricula" m
SET "cicloLectivoId" = COALESCE(
  (SELECT c."id" FROM "CicloLectivo" c
    WHERE m."fecha" BETWEEN c."fechaIni" AND c."fechaFin"
    ORDER BY c."fechaIni" DESC LIMIT 1),
  (SELECT c."id" FROM "CicloLectivo" c
    WHERE c."fechaIni" <= m."fecha"
    ORDER BY c."fechaIni" DESC LIMIT 1),
  (SELECT MIN(c."id") FROM "CicloLectivo" c)
);

ALTER TABLE "Matricula" ALTER COLUMN "cicloLectivoId" SET NOT NULL;

-- Una matrícula por estudiante y ciclo: si había más de una, se conserva la más reciente.
DELETE FROM "Matricula" m
WHERE EXISTS (
  SELECT 1 FROM "Matricula" otra
  WHERE otra."estudianteDni" = m."estudianteDni"
    AND otra."cicloLectivoId" = m."cicloLectivoId"
    AND (otra."fecha" > m."fecha" OR (otra."fecha" = m."fecha" AND otra."id" > m."id"))
);
CREATE UNIQUE INDEX "Matricula_estudianteDni_cicloLectivoId_key" ON "Matricula"("estudianteDni", "cicloLectivoId");

CREATE INDEX "Matricula_cicloLectivoId_idx" ON "Matricula"("cicloLectivoId");
ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_cicloLectivoId_fkey" FOREIGN KEY ("cicloLectivoId") REFERENCES "CicloLectivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Atributos de dominio con nombre propio ─────────────────────────────────
ALTER TABLE "Aula" RENAME COLUMN "activo" TO "habilitada";
ALTER TABLE "CicloLectivo" RENAME COLUMN "activo" TO "actual";

-- A lo sumo un ciclo actual: si había varios marcados, queda el que empezó último.
UPDATE "CicloLectivo" SET "actual" = false
WHERE "actual" AND "id" <> (
  SELECT "id" FROM "CicloLectivo" WHERE "actual" ORDER BY "fechaIni" DESC LIMIT 1
);

-- ─── Materia / Persona ──────────────────────────────────────────────────────
ALTER TABLE "Materia" DROP COLUMN "curricular";

DROP TABLE "Persona";

-- Permisos del recurso Personas (p85-p88), que ya no existe. La tabla
-- intermedia _RolPermiso borra en cascada.
DELETE FROM "Permiso" WHERE "codigo" IN ('p85', 'p86', 'p87', 'p88');
