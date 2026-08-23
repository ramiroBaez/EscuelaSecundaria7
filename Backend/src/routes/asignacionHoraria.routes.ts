import { Router } from "express";
import * as asignacionHorariaController from "../controllers/asignacionHoraria.controller";

const router = Router();

router.get("/", asignacionHorariaController.getAll);
router.get("/:id", asignacionHorariaController.getById);
router.post("/", asignacionHorariaController.create);
router.put("/:id", asignacionHorariaController.update);
router.delete("/:id", asignacionHorariaController.remove);

export default router;
