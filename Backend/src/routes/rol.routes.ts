import { Router } from "express";
import * as rolController from "../controllers/rol.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { rolCreateSchema, rolUpdateSchema } from "../validations/rol.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", rolController.getAll);
router.get("/:id", validateParams(idParamSchema), rolController.getById);
router.post("/", validate(rolCreateSchema), rolController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(rolUpdateSchema),
  rolController.update,
);
router.delete("/:id", validateParams(idParamSchema), rolController.remove);

export default router;
