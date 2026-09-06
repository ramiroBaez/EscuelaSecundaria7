import { Router } from "express";
import * as aulaController from "../controllers/aula.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { aulaCreateSchema, aulaUpdateSchema } from "../validations/aula.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", aulaController.getAll);
router.get("/:id", validateParams(idParamSchema), aulaController.getById);
router.post("/", validate(aulaCreateSchema), aulaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(aulaUpdateSchema),
  aulaController.update,
);
router.delete("/:id", validateParams(idParamSchema), aulaController.remove);

export default router;
