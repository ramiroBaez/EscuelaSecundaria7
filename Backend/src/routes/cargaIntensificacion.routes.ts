import { Router } from "express";
import * as cargaIntensificacionController from "../controllers/cargaIntensificacion.controller";

const router = Router();

router.get("/", cargaIntensificacionController.getAll);
router.get("/:id", cargaIntensificacionController.getById);
router.post("/", cargaIntensificacionController.create);
router.put("/:id", cargaIntensificacionController.update);
router.delete("/:id", cargaIntensificacionController.remove);

export default router;
