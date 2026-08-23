import { Router } from "express";
import * as cursadaController from "../controllers/cursada.controller";

const router = Router();

router.get("/", cursadaController.getAll);
router.get("/:id", cursadaController.getById);
router.post("/", cursadaController.create);
router.put("/:id", cursadaController.update);
router.delete("/:id", cursadaController.remove);

export default router;
