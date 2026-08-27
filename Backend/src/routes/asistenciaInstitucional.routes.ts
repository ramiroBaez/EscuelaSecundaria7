import { Router } from "express";
import * as asistenciaInstitucionalController from "../controllers/asistenciaInstitucional.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { asistenciaInstitucionalCreateSchema, asistenciaInstitucionalUpdateSchema } from "../validations/asistenciaInstitucional.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", asistenciaInstitucionalController.getAll);
router.get("/:id", validateParams(idParamSchema), asistenciaInstitucionalController.getById);
router.post("/", validate(asistenciaInstitucionalCreateSchema), asistenciaInstitucionalController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(asistenciaInstitucionalUpdateSchema),
  asistenciaInstitucionalController.update,
);
router.delete("/:id", validateParams(idParamSchema), asistenciaInstitucionalController.remove);

export default router;
