import { Router } from "express";
import * as asistenciaInstitucionalController from "../controllers/asistenciaInstitucional.controller";

const router = Router();

router.get("/", asistenciaInstitucionalController.getAll);
router.get("/:id", asistenciaInstitucionalController.getById);
router.post("/", asistenciaInstitucionalController.create);
router.put("/:id", asistenciaInstitucionalController.update);
router.delete("/:id", asistenciaInstitucionalController.remove);

export default router;
