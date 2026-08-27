import { Router } from "express";
import * as contactoEmergenciaController from "../controllers/contactoEmergencia.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { contactoEmergenciaCreateSchema, contactoEmergenciaUpdateSchema } from "../validations/contactoEmergencia.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", contactoEmergenciaController.getAll);
router.get("/:id", validateParams(idParamSchema), contactoEmergenciaController.getById);
router.post("/", validate(contactoEmergenciaCreateSchema), contactoEmergenciaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(contactoEmergenciaUpdateSchema),
  contactoEmergenciaController.update,
);
router.delete("/:id", validateParams(idParamSchema), contactoEmergenciaController.remove);

export default router;
