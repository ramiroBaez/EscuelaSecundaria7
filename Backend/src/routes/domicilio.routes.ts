import { Router } from "express";
import * as domicilioController from "../controllers/domicilio.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { domicilioCreateSchema, domicilioUpdateSchema } from "../validations/domicilio.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", domicilioController.getAll);
router.get("/:id", validateParams(idParamSchema), domicilioController.getById);
router.post("/", validate(domicilioCreateSchema), domicilioController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(domicilioUpdateSchema),
  domicilioController.update,
);
router.delete("/:id", validateParams(idParamSchema), domicilioController.remove);

export default router;
