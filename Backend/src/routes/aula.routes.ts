import { Router } from "express";
import * as aulaController from "../controllers/aula.controller";

const router = Router();

router.get("/", aulaController.getAll);
router.get("/:id", aulaController.getById);
router.post("/", aulaController.create);
router.put("/:id", aulaController.update);
router.delete("/:id", aulaController.remove);

export default router;
