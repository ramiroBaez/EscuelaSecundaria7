import { Router } from "express";
import * as cargaNumericaController from "../controllers/cargaNumerica.controller";

const router = Router();

router.get("/", cargaNumericaController.getAll);
router.get("/:id", cargaNumericaController.getById);
router.post("/", cargaNumericaController.create);
router.put("/:id", cargaNumericaController.update);
router.delete("/:id", cargaNumericaController.remove);

export default router;
