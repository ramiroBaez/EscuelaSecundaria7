import { Router } from "express";
import * as permisoController from "../controllers/permiso.controller";

const router = Router();

router.get("/", permisoController.getAll);
router.get("/:id", permisoController.getById);
router.post("/", permisoController.create);
router.put("/:id", permisoController.update);
router.delete("/:id", permisoController.remove);

export default router;
