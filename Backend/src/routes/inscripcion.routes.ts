import { Router } from "express";
import * as inscripcionController from "../controllers/inscripcion.controller";
import { validate, validateParams } from "../middlewares/validate.middleware";
import { authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import {
  inscripcionCreateSchema,
  inscripcionUpdateSchema,
  notaFinalSchema,
} from "../validations/inscripcion.validation";
import { idParamSchema } from "../validations/common.validation";

const router = Router();

// La autenticacion (authenticate) se aplica de forma global en app.ts; aca
// solo se declara el permiso que exige cada operacion. `authorize` va antes de
// `validate`: no tiene sentido validar el body de quien no puede ejecutar la
// accion, y evita filtrar reglas de negocio en los mensajes de validacion.
const P = PERMISOS.INSCRIPCIONES;

router.get("/", authorize(P.ver), inscripcionController.getAll);
router.get("/:id", authorize(P.ver), validateParams(idParamSchema), inscripcionController.getById);
router.post("/", authorize(P.crear), validate(inscripcionCreateSchema), inscripcionController.create);
router.put(
  "/:id",
  authorize(P.editar),
  validateParams(idParamSchema),
  validate(inscripcionUpdateSchema),
  inscripcionController.update,
);
// Nota final: la carga el Docente de la cursada (el service aplica su alcance). Sin permiso
// propio: se exige `CARGAS_NUMERICAS.editar`, que tienen exactamente el Administrador y el Docente.
router.patch(
  "/:id/nota-final",
  authorize(PERMISOS.CARGAS_NUMERICAS.editar),
  validateParams(idParamSchema),
  validate(notaFinalSchema),
  inscripcionController.actualizarNotaFinal,
);
// Baja logica (HU-053): la inscripcion pasa a Discontinuo. Reincorporar (HU-055) la vuelve a Regular.
router.patch("/:id", authorize(P.editar), validateParams(idParamSchema), inscripcionController.darDeBaja);
router.patch(
  "/:id/reincorporar",
  authorize(P.editar),
  validateParams(idParamSchema),
  inscripcionController.reincorporar,
);
// Borrado fisico: solo el Administrador tiene este permiso, y solo si no tiene calificaciones.
router.delete("/:id", authorize(P.eliminar), validateParams(idParamSchema), inscripcionController.remove);

export default router;
