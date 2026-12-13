import { Router } from "express";
import * as reportesController from "../controllers/reportes.controller";
import { validate, validateParams, validateQuery } from "../middlewares/validate.middleware";
import { authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import { cicloQuerySchema, cursoIdParamSchema, dniParamSchema } from "../validations/reportes.validation";
import { envioReporteSchema } from "../validations/envioReporte.validation";

const router = Router();

// Todos exigen REPORTES.ver (Administrador, conducción y EMATP).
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

// Mandar un reporte por correo: además hay que poder ver los contactos (un `authorize` por permiso).
router.post(
  "/envios",
  authorize(P.ver),
  authorize(PERMISOS.CONTACTOS_EMERGENCIA.ver),
  validate(envioReporteSchema),
  reportesController.enviar,
);

export default router;
