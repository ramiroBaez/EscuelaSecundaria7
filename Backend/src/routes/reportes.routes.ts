import { Router } from "express";
import * as reportesController from "../controllers/reportes.controller";
import { validateParams, validateQuery } from "../middlewares/validate.middleware";
import { authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import { cicloQuerySchema, cursoIdParamSchema } from "../validations/reportes.validation";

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

export default router;
