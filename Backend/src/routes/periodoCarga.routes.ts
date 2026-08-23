import { Router } from "express";
import * as periodoCargaController from "../controllers/periodoCarga.controller";

const router = Router();

router.get("/", periodoCargaController.getAll);
router.get("/:id", periodoCargaController.getById);
router.post("/", periodoCargaController.create);
router.put("/:id", periodoCargaController.update);
router.delete("/:id", periodoCargaController.remove);

export default router;
