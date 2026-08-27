import { Router } from "express";
import * as personaController from "../controllers/persona.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { personaCreateSchema, personaUpdateSchema } from "../validations/persona.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", personaController.getAll);
router.get("/:id", validateParams(idParamSchema), personaController.getById);
router.post("/", validate(personaCreateSchema), personaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(personaUpdateSchema),
  personaController.update,
);
router.delete("/:id", validateParams(idParamSchema), personaController.remove);

export default router;
