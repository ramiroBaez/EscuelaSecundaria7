import { Router } from "express";
import * as mesasDeExamenController from "../controllers/mesasDeExamen.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { mesasDeExamenCreateSchema, mesasDeExamenUpdateSchema } from "../validations/mesasDeExamen.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", mesasDeExamenController.getAll);
router.get("/:id", validateParams(idParamSchema), mesasDeExamenController.getById);
router.post("/", validate(mesasDeExamenCreateSchema), mesasDeExamenController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(mesasDeExamenUpdateSchema),
  mesasDeExamenController.update,
);
router.delete("/:id", validateParams(idParamSchema), mesasDeExamenController.remove);

export default router;
