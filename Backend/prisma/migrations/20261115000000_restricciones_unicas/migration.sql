-- Restricciones únicas del dominio (ver Dominio.md, "Decisiones de implementación").

-- CreateIndex
CREATE UNIQUE INDEX "AsistenciaInstitucional_estudianteDni_fecha_key" ON "AsistenciaInstitucional"("estudianteDni", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "CargaIntensificacion_inscripcionId_periodoCargaId_key" ON "CargaIntensificacion"("inscripcionId", "periodoCargaId");

-- CreateIndex
CREATE UNIQUE INDEX "CargaNumerica_inscripcionId_periodoCargaId_key" ON "CargaNumerica"("inscripcionId", "periodoCargaId");

-- CreateIndex
CREATE UNIQUE INDEX "CargaValorativa_inscripcionId_periodoCargaId_key" ON "CargaValorativa"("inscripcionId", "periodoCargaId");

-- CreateIndex
CREATE UNIQUE INDEX "Cursada_cursoId_materiaId_cicloLectivoId_key" ON "Cursada"("cursoId", "materiaId", "cicloLectivoId");

-- CreateIndex
CREATE UNIQUE INDEX "Inscripcion_estudianteDni_cursadaId_key" ON "Inscripcion"("estudianteDni", "cursadaId");

-- CreateIndex
CREATE UNIQUE INDEX "InscripcionMesa_mesaId_estudianteDni_key" ON "InscripcionMesa"("mesaId", "estudianteDni");

-- CreateIndex
CREATE UNIQUE INDEX "Personal_dni_key" ON "Personal"("dni");


-- A lo sumo un ciclo lectivo puede ser el actual. Prisma no modela índices
-- parciales, así que va a mano (no aparece en schema.prisma).
CREATE UNIQUE INDEX "CicloLectivo_actual_unico" ON "CicloLectivo"("actual") WHERE "actual";
