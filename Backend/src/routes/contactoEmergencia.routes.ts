import { Router } from "express";
import * as contactoEmergenciaController from "../controllers/contactoEmergencia.controller";

const router = Router();

router.get("/", contactoEmergenciaController.getAll);
router.get("/:id", contactoEmergenciaController.getById);
router.post("/", contactoEmergenciaController.create);
router.put("/:id", contactoEmergenciaController.update);
router.delete("/:id", contactoEmergenciaController.remove);

export default router;
