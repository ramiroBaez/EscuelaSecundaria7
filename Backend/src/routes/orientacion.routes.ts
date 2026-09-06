import { Router } from "express";
import * as orientacionController from "../controllers/orientacion.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { orientacionCreateSchema, orientacionUpdateSchema } from "../validations/orientacion.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", orientacionController.getAll);
router.get("/:id", validateParams(idParamSchema), orientacionController.getById);
router.post("/", validate(orientacionCreateSchema), orientacionController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(orientacionUpdateSchema),
  orientacionController.update,
);
router.delete("/:id", validateParams(idParamSchema), orientacionController.remove);

export default router;
