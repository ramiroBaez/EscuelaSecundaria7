import { Router } from "express";
import * as cursoController from "../controllers/curso.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { cursoCreateSchema, cursoUpdateSchema } from "../validations/curso.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", cursoController.getAll);
router.get("/:id", validateParams(idParamSchema), cursoController.getById);
router.post("/", validate(cursoCreateSchema), cursoController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(cursoUpdateSchema),
  cursoController.update,
);
router.delete("/:id", validateParams(idParamSchema), cursoController.remove);

export default router;
