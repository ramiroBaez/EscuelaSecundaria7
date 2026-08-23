import { Router } from "express";
import * as personalController from "../controllers/personal.controller";

const router = Router();

router.get("/", personalController.getAll);
router.get("/:id", personalController.getById);
router.post("/", personalController.create);
router.put("/:id", personalController.update);
router.delete("/:id", personalController.remove);

export default router;
