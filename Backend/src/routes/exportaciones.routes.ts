import { Router } from "express";
import type { ZodType } from "zod";
import { authorize } from "../middlewares/auth.middleware";
import { validateQuery } from "../middlewares/validate.middleware";
import { PERMISOS } from "../constants/permisos";
import { exportar } from "../controllers/exportaciones.controller";
import type { Exportador } from "../exports/excel/tipos";
import { exportarBoletin } from "../exports/excel/exportadores/boletin";
import { exportarEstudiantes } from "../exports/excel/exportadores/estudiantes";
import { exportarInscriptosCursada } from "../exports/excel/exportadores/inscriptosCursada";
import { exportarInscriptosMesa } from "../exports/excel/exportadores/inscriptosMesa";
import { exportarIntensificaciones } from "../exports/excel/exportadores/intensificaciones";
import { exportarMatriculados } from "../exports/excel/exportadores/matriculados";
import { exportarMetricas } from "../exports/excel/exportadores/metricas";
import { exportarPersonal } from "../exports/excel/exportadores/personal";
import { exportarTotalizadora } from "../exports/excel/exportadores/totalizadora";
import * as esquemas from "../validations/exportacion.validation";

const router = Router();

/** Cada exportación exige el mismo permiso que la pantalla de la que sale. */
function exportacion<Filtros>(
  ruta: string,
  permiso: string,
  esquema: ZodType<Filtros>,
  exportador: Exportador<Filtros>,
) {
  router.get(ruta, authorize(permiso), validateQuery(esquema), exportar(esquema, exportador));
}

exportacion("/totalizadora", PERMISOS.REPORTES.ver, esquemas.exportarTotalizadoraSchema, exportarTotalizadora);
exportacion("/boletin", PERMISOS.REPORTES.ver, esquemas.exportarBoletinSchema, exportarBoletin);
exportacion("/metricas", PERMISOS.REPORTES.ver, esquemas.exportarMetricasSchema, exportarMetricas);
exportacion("/estudiantes", PERMISOS.ESTUDIANTES.ver, esquemas.exportarEstudiantesSchema, exportarEstudiantes);
exportacion("/personal", PERMISOS.PERSONAL.ver, esquemas.exportarPersonalSchema, exportarPersonal);
exportacion("/matriculados", PERMISOS.MATRICULAS.ver, esquemas.exportarMatriculadosSchema, exportarMatriculados);
exportacion(
  "/inscriptos-cursada",
  PERMISOS.INSCRIPCIONES.ver,
  esquemas.exportarInscriptosCursadaSchema,
  exportarInscriptosCursada,
);
exportacion(
  "/inscriptos-mesa",
  PERMISOS.INSCRIPCIONES_MESA.ver,
  esquemas.exportarInscriptosMesaSchema,
  exportarInscriptosMesa,
);
exportacion(
  "/intensificaciones",
  PERMISOS.CARGAS_INTENSIFICACION.ver,
  esquemas.exportarIntensificacionesSchema,
  exportarIntensificaciones,
);

export default router;
