import { Router } from "express";
import * as estudianteController from "../controllers/estudiante.controller";

const router = Router();

router.get("/", estudianteController.getAll);
router.get("/:id", estudianteController.getById);
router.post("/", estudianteController.create);
router.put("/:id", estudianteController.update);
router.delete("/:id", estudianteController.remove);

export default router;
