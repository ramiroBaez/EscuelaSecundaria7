import { Router } from "express";
import * as permisoController from "../controllers/permiso.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { permisoCreateSchema, permisoUpdateSchema } from "../validations/permiso.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", permisoController.getAll);
router.get("/:id", validateParams(idParamSchema), permisoController.getById);
router.post("/", validate(permisoCreateSchema), permisoController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(permisoUpdateSchema),
  permisoController.update,
);
router.delete("/:id", validateParams(idParamSchema), permisoController.remove);

export default router;
