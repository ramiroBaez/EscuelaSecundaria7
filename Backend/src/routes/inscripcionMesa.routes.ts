import { Router } from "express";
import * as inscripcionMesaController from "../controllers/inscripcionMesa.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { inscripcionMesaCreateSchema, inscripcionMesaUpdateSchema } from "../validations/inscripcionMesa.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", inscripcionMesaController.getAll);
router.get("/:id", validateParams(idParamSchema), inscripcionMesaController.getById);
router.post("/", validate(inscripcionMesaCreateSchema), inscripcionMesaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(inscripcionMesaUpdateSchema),
  inscripcionMesaController.update,
);
router.delete("/:id", validateParams(idParamSchema), inscripcionMesaController.remove);

export default router;
