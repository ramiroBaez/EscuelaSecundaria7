import { Router } from "express";
import * as cargaValorativaController from "../controllers/cargaValorativa.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { cargaValorativaCreateSchema, cargaValorativaUpdateSchema } from "../validations/cargaValorativa.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", cargaValorativaController.getAll);
router.get("/:id", validateParams(idParamSchema), cargaValorativaController.getById);
router.post("/", validate(cargaValorativaCreateSchema), cargaValorativaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(cargaValorativaUpdateSchema),
  cargaValorativaController.update,
);
router.delete("/:id", validateParams(idParamSchema), cargaValorativaController.remove);

export default router;
