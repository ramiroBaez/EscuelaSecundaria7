import { Router } from "express";
import * as materiaController from "../controllers/materia.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { materiaCreateSchema, materiaUpdateSchema } from "../validations/materia.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", materiaController.getAll);
router.get("/:id", validateParams(idParamSchema), materiaController.getById);
router.post("/", validate(materiaCreateSchema), materiaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(materiaUpdateSchema),
  materiaController.update,
);
router.delete("/:id", validateParams(idParamSchema), materiaController.remove);

export default router;
