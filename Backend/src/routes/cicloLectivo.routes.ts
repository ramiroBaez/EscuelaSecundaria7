import { Router } from "express";
import * as cicloLectivoController from "../controllers/cicloLectivo.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { cicloLectivoCreateSchema, cicloLectivoUpdateSchema } from "../validations/cicloLectivo.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", cicloLectivoController.getAll);
router.get("/:id", validateParams(idParamSchema), cicloLectivoController.getById);
router.post("/", validate(cicloLectivoCreateSchema), cicloLectivoController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(cicloLectivoUpdateSchema),
  cicloLectivoController.update,
);
router.delete("/:id", validateParams(idParamSchema), cicloLectivoController.remove);

export default router;
