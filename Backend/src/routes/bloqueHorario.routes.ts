import { Router } from "express";
import * as bloqueHorarioController from "../controllers/bloqueHorario.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { bloqueHorarioCreateSchema, bloqueHorarioUpdateSchema } from "../validations/bloqueHorario.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", bloqueHorarioController.getAll);
router.get("/:id", validateParams(idParamSchema), bloqueHorarioController.getById);
router.post("/", validate(bloqueHorarioCreateSchema), bloqueHorarioController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(bloqueHorarioUpdateSchema),
  bloqueHorarioController.update,
);
router.delete("/:id", validateParams(idParamSchema), bloqueHorarioController.remove);

export default router;
