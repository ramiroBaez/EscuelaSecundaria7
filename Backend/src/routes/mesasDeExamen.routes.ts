import { Router } from "express";
import * as mesasDeExamenController from "../controllers/mesasDeExamen.controller";

const router = Router();

router.get("/", mesasDeExamenController.getAll);
router.get("/:id", mesasDeExamenController.getById);
router.post("/", mesasDeExamenController.create);
router.put("/:id", mesasDeExamenController.update);
router.delete("/:id", mesasDeExamenController.remove);

export default router;
