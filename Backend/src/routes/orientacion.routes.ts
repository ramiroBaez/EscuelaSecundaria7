import { Router } from "express";
import * as orientacionController from "../controllers/orientacion.controller";

const router = Router();

router.get("/", orientacionController.getAll);
router.get("/:id", orientacionController.getById);
router.post("/", orientacionController.create);
router.put("/:id", orientacionController.update);
router.delete("/:id", orientacionController.remove);

export default router;
