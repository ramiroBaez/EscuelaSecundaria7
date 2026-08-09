import { Router } from "express";
import * as materiaController from "../controllers/materia.controller";

const router = Router();

router.get("/", materiaController.getAll);
router.get("/:id", materiaController.getById);
router.post("/", materiaController.create);

export default router;

