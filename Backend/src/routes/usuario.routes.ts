import { Router } from "express";
import * as usuarioController from "../controllers/usuario.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { usuarioCreateSchema, usuarioUpdateSchema } from "../validations/usuario.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

router.get("/", usuarioController.getAll);
router.get("/:id", validateParams(idParamSchema), usuarioController.getById);
router.post("/", validate(usuarioCreateSchema), usuarioController.create);
router.put(
  "/:id",
  validateParams(idParamSchema),
  validate(usuarioUpdateSchema),
  usuarioController.update,
);
router.delete("/:id", validateParams(idParamSchema), usuarioController.remove);

export default router;
