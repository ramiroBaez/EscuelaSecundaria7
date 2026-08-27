import { Router } from "express";
import * as periodoCargaController from "../controllers/periodoCarga.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { periodoCargaCreateSchema, periodoCargaUpdateSchema } from "../validations/periodoCarga.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", periodoCargaController.getAll);
router.get("/:id", validateParams(idParamSchema), periodoCargaController.getById);
router.post("/", validate(periodoCargaCreateSchema), periodoCargaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(periodoCargaUpdateSchema),
  periodoCargaController.update,
);
router.delete("/:id", validateParams(idParamSchema), periodoCargaController.remove);

export default router;
