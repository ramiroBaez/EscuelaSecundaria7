import { Router } from "express";
import * as matriculaController from "../controllers/matricula.controller";

const router = Router();

router.get("/", matriculaController.getAll);
router.get("/:id", matriculaController.getById);
router.post("/", matriculaController.create);
router.put("/:id", matriculaController.update);
router.delete("/:id", matriculaController.remove);

export default router;
