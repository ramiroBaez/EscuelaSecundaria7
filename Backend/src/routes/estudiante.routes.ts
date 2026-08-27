import { Router } from "express";
import * as estudianteController from "../controllers/estudiante.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { estudianteCreateSchema, estudianteUpdateSchema } from "../validations/estudiante.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", estudianteController.getAll);
router.get("/:id", validateParams(idParamSchema), estudianteController.getById);
router.post("/", validate(estudianteCreateSchema), estudianteController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(estudianteUpdateSchema),
  estudianteController.update,
);
router.delete("/:id", validateParams(idParamSchema), estudianteController.remove);

export default router;
