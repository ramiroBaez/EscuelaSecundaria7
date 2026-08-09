import { Router } from "express";
import * as materiaController from "../controllers/materia.controller";

const router = Router();

router.get("/", materiaController.getAll);
router.get("/:id", materiaController.getById);
router.post("/", materiaController.create);
router.put("/:id", materiaController.update);
router.patch("/:id", materiaController.deactivate);

export default router;

