import { Router } from "express";
import * as cargaValorativaController from "../controllers/cargaValorativa.controller";

const router = Router();

router.get("/", cargaValorativaController.getAll);
router.get("/:id", cargaValorativaController.getById);
router.post("/", cargaValorativaController.create);
router.put("/:id", cargaValorativaController.update);
router.delete("/:id", cargaValorativaController.remove);

export default router;
