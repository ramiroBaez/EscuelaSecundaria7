import { Router } from "express";
import * as personalController from "../controllers/personal.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { personalCreateSchema, personalUpdateSchema } from "../validations/personal.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", personalController.getAll);
router.get("/:id", validateParams(idParamSchema), personalController.getById);
router.post("/", validate(personalCreateSchema), personalController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(personalUpdateSchema),
  personalController.update,
);
router.delete("/:id", validateParams(idParamSchema), personalController.remove);

export default router;
