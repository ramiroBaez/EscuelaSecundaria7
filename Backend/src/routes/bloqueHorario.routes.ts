import { Router } from "express";
import * as bloqueHorarioController from "../controllers/bloqueHorario.controller";

const router = Router();

router.get("/", bloqueHorarioController.getAll);
router.get("/:id", bloqueHorarioController.getById);
router.post("/", bloqueHorarioController.create);
router.put("/:id", bloqueHorarioController.update);
router.delete("/:id", bloqueHorarioController.remove);

export default router;
