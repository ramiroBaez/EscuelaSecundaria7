import { Router } from "express";
import * as cursoController from "../controllers/curso.controller";

const router = Router();

router.get("/", cursoController.getAll);
router.get("/:id", cursoController.getById);
router.post("/", cursoController.create);
router.put("/:id", cursoController.update);
router.delete("/:id", cursoController.remove);

export default router;
