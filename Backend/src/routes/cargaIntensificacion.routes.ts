import { Router } from "express";
import * as cargaIntensificacionController from "../controllers/cargaIntensificacion.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { cargaIntensificacionCreateSchema, cargaIntensificacionUpdateSchema } from "../validations/cargaIntensificacion.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", cargaIntensificacionController.getAll);
router.get("/:id", validateParams(idParamSchema), cargaIntensificacionController.getById);
router.post("/", validate(cargaIntensificacionCreateSchema), cargaIntensificacionController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(cargaIntensificacionUpdateSchema),
  cargaIntensificacionController.update,
);
router.delete("/:id", validateParams(idParamSchema), cargaIntensificacionController.remove);

export default router;
