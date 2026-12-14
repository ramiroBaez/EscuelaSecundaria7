import { Router } from "express";
import * as cursadaController from "../controllers/cursada.controller";
import { validate, validateParams, validateQuery } from "../middlewares/validate.middleware";
import { authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import { cantidadClasesSchema, cursadaCreateSchema, cursadaUpdateSchema } from "../validations/cursada.validation";
import { idParamSchema, misRecursosQuerySchema } from "../validations/common.validation";

const router = Router();

// La autenticacion (authenticate) se aplica de forma global en app.ts; aca
// solo se declara el permiso que exige cada operacion. `authorize` va antes de
// `validate`: no tiene sentido validar el body de quien no puede ejecutar la
// accion, y evita filtrar reglas de negocio en los mensajes de validacion.
const P = PERMISOS.CURSADAS;

router.get("/", authorize(P.ver), cursadaController.getAll);
// Lo que el usuario tiene a cargo (antes de "/:id" para que no se tome como id).
router.get("/mias", authorize(P.ver), validateQuery(misRecursosQuerySchema), cursadaController.mias);
router.get("/:id", authorize(P.ver), validateParams(idParamSchema), cursadaController.getById);
router.post("/", authorize(P.crear), validate(cursadaCreateSchema), cursadaController.create);
router.put(
  "/:id",
  authorize(P.editar),
  validateParams(idParamSchema),
  validate(cursadaUpdateSchema),
  cursadaController.update,
);
// Cantidad de clases dictadas: lo carga el Docente de la cursada (el service aplica su
// alcance). No tiene permiso propio: se exige `CARGAS_NUMERICAS.editar`, que tienen
// exactamente el Administrador y el Docente, los dos roles que pueden hacerlo.
router.patch(
  "/:id/cantidad-clases",
  authorize(PERMISOS.CARGAS_NUMERICAS.editar),
  validateParams(idParamSchema),
  validate(cantidadClasesSchema),
  cursadaController.actualizarCantidadClases,
);
// Borrado fisico: solo el Administrador tiene este permiso.
router.delete("/:id", authorize(P.eliminar), validateParams(idParamSchema), cursadaController.remove);

export default router;
