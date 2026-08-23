import { Router } from "express";
import * as inscripcionMesaController from "../controllers/inscripcionMesa.controller";

const router = Router();

router.get("/", inscripcionMesaController.getAll);
router.get("/:id", inscripcionMesaController.getById);
router.post("/", inscripcionMesaController.create);
router.put("/:id", inscripcionMesaController.update);
router.delete("/:id", inscripcionMesaController.remove);

export default router;
