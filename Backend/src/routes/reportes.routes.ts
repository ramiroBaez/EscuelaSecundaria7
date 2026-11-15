import { Router } from "express";
import * as reportesController from "../controllers/reportes.controller";
import { validateParams, validateQuery } from "../middlewares/validate.middleware";
import { authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import { cicloQuerySchema, cursoIdParamSchema, dniParamSchema } from "../validations/reportes.validation";

const router = Router();

// Reportes de solo lectura: todos exigen REPORTES.ver (Administrador, conducción y EMATP).
const P = PERMISOS.REPORTES;

router.get(
  "/totalizadora/:cursoId",
  authorize(P.ver),
  validateParams(cursoIdParamSchema),
  validateQuery(cicloQuerySchema),
  reportesController.totalizadora,
);

router.get(
  "/boletin/:dni",
  authorize(P.ver),
  validateParams(dniParamSchema),
  validateQuery(cicloQuerySchema),
  reportesController.boletin,
);

router.get("/certificado/:dni", authorize(P.ver), validateParams(dniParamSchema), reportesController.certificado);

router.get("/metricas", authorize(P.ver), validateQuery(cicloQuerySchema), reportesController.metricas);

export default router;
