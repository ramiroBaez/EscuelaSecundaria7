import { Router } from "express";
import * as domicilioController from "../controllers/domicilio.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import { domicilioUpdateSchema } from "../validations/domicilio.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

// La autenticacion (authenticate) se aplica de forma global en index.ts; aca
// solo se declara el permiso que exige cada operacion. `authorize` va antes de
// `validate`: no tiene sentido validar el body de quien no puede ejecutar la
// accion, y evita filtrar reglas de negocio en los mensajes de validacion.
const P = PERMISOS.DOMICILIOS;

router.get("/", authorize(P.ver), domicilioController.getAll);
router.get("/:id", authorize(P.ver), validateParams(idParamSchema), domicilioController.getById);
// No hay POST ni DELETE: el domicilio se crea y se borra junto con el estudiante
// (ver estudiante.service), que reutiliza el de un hermano si coincide.
router.put(
  "/:id",
  authorize(P.editar),
  validateParams(idParamSchema),
  validate(domicilioUpdateSchema),
  domicilioController.update,
);
// Borrado fisico: solo el Administrador tiene este permiso.

export default router;
