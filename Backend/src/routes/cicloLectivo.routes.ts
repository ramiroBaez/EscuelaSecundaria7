import { Router } from "express";
import * as cicloLectivoController from "../controllers/cicloLectivo.controller";

const router = Router();

router.get("/", cicloLectivoController.getAll);
router.get("/:id", cicloLectivoController.getById);
router.post("/", cicloLectivoController.create);
router.put("/:id", cicloLectivoController.update);
router.delete("/:id", cicloLectivoController.remove);

export default router;
