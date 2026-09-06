import { Router } from "express";
import * as inscripcionController from "../controllers/inscripcion.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { inscripcionCreateSchema, inscripcionUpdateSchema } from "../validations/inscripcion.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", inscripcionController.getAll);
router.get("/:id", validateParams(idParamSchema), inscripcionController.getById);
router.post("/", validate(inscripcionCreateSchema), inscripcionController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(inscripcionUpdateSchema),
  inscripcionController.update,
);
router.delete("/:id", validateParams(idParamSchema), inscripcionController.remove);

export default router;
