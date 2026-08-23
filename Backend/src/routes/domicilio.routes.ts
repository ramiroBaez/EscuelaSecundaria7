import { Router } from "express";
import * as domicilioController from "../controllers/domicilio.controller";

const router = Router();

router.get("/", domicilioController.getAll);
router.get("/:id", domicilioController.getById);
router.post("/", domicilioController.create);
router.put("/:id", domicilioController.update);
router.delete("/:id", domicilioController.remove);

export default router;
