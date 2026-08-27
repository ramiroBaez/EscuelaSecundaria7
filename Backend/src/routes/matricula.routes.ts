import { Router } from "express";
import * as matriculaController from "../controllers/matricula.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { matriculaCreateSchema, matriculaUpdateSchema } from "../validations/matricula.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", matriculaController.getAll);
router.get("/:id", validateParams(idParamSchema), matriculaController.getById);
router.post("/", validate(matriculaCreateSchema), matriculaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(matriculaUpdateSchema),
  matriculaController.update,
);
router.delete("/:id", validateParams(idParamSchema), matriculaController.remove);

export default router;
