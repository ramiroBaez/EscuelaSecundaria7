import { Router } from "express";
import * as cursadaController from "../controllers/cursada.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { cursadaCreateSchema, cursadaUpdateSchema } from "../validations/cursada.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", cursadaController.getAll);
router.get("/:id", validateParams(idParamSchema), cursadaController.getById);
router.post("/", validate(cursadaCreateSchema), cursadaController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(cursadaUpdateSchema),
  cursadaController.update,
);
router.delete("/:id", validateParams(idParamSchema), cursadaController.remove);

export default router;
