import { Router } from "express";
import * as cargaNumericaController from "../controllers/cargaNumerica.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { cargaNumericaCreateSchema, cargaNumericaUpdateSchema } from "../validations/cargaNumerica.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", cargaNumericaController.getAll);
router.get("/:id", validateParams(idParamSchema), cargaNumericaController.getById);
router.post("/", validate(cargaNumericaCreateSchema), cargaNumericaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(cargaNumericaUpdateSchema),
  cargaNumericaController.update,
);
router.delete("/:id", validateParams(idParamSchema), cargaNumericaController.remove);

export default router;
