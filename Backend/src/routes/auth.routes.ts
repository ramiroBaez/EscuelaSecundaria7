import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { validate } from "../middlewares/validate.middleware";
import { limitarPeticiones } from "../middlewares/rateLimit.middleware";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { PERMISOS } from "../constants/permisos";
import {
  cambiarContraseniaSchema,
  loginSchema,
  olvideContraseniaSchema,
  perfilUpdateSchema,
  preferenciasUpdateSchema,
  registerSchema,
  restablecerContraseniaSchema,
} from "../validations/auth.validation";

const router = Router();

// Pública: es la única forma de obtener un token.
router.post("/login", validate(loginSchema), authController.login);

// Públicas: quien olvidó la contraseña no puede tener token.
router.post(
  "/forgot-password",
  limitarPeticiones({ maximo: 5, ventanaMs: 15 * 60_000 }),
  validate(olvideContraseniaSchema),
  authController.olvideContrasenia,
);
router.post(
  "/reset-password",
  limitarPeticiones({ maximo: 10, ventanaMs: 15 * 60_000 }),
  validate(restablecerContraseniaSchema),
  authController.restablecerContrasenia,
);

// Protegida: dar de alta usuarios es una operación administrativa. Requiere
// "Crear Usuarios", que solo tiene el Administrador. Un register público
// dejaría que cualquiera con un email institucional se auto-asigne roles.
router.post(
  "/register",
  authenticate,
  authorize(PERMISOS.USUARIOS.crear),
  validate(registerSchema),
  authController.register,
);

// Devuelve la identidad y los permisos efectivos del token actual.
router.get("/yo", authenticate, authController.yo);

// Perfil propio: cualquier usuario autenticado, sin permiso específico. Solo opera sobre
// su propio Personal/Usuario (sale del token), así que no hay nada que acotar por fila.
router.get("/yo/perfil", authenticate, authController.perfil);
router.put("/yo/perfil", authenticate, validate(perfilUpdateSchema), authController.actualizarPerfil);
router.put(
  "/yo/preferencias",
  authenticate,
  validate(preferenciasUpdateSchema),
  authController.actualizarPreferencias,
);
router.put(
  "/yo/contrasenia",
  authenticate,
  validate(cambiarContraseniaSchema),
  authController.cambiarContrasenia,
);

export default router;
