import { Router } from "express";
import * as asignacionHorariaController from "../controllers/asignacionHoraria.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { asignacionHorariaCreateSchema, asignacionHorariaUpdateSchema } from "../validations/asignacionHoraria.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", asignacionHorariaController.getAll);
router.get("/:id", validateParams(idParamSchema), asignacionHorariaController.getById);
router.post("/", validate(asignacionHorariaCreateSchema), asignacionHorariaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(asignacionHorariaUpdateSchema),
  asignacionHorariaController.update,
);
router.delete("/:id", validateParams(idParamSchema), asignacionHorariaController.remove);

export default router;
