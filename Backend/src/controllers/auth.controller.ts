import { Request, Response } from "express";
import * as authService from "../services/auth.service";
import * as recuperacionService from "../services/recuperacion.service";
import { obtenerUsuarioAutenticado } from "../middlewares/auth.middleware";

/** POST /api/auth/login -> 200 { token, usuario } | 400 | 401 */
export async function login(req: Request, res: Response) {
  const resultado = await authService.login(req.body);
  return res.status(200).json(resultado);
}

/** POST /api/auth/register -> 201 usuario | 400 | 401 | 403 | 404 | 409 */
export async function register(req: Request, res: Response) {
  const creado = await authService.register(req.body);
  return res.status(201).json(creado);
}

/** GET /api/auth/yo -> 200 con la identidad y los permisos efectivos del token. */
export async function yo(req: Request, res: Response) {
  return res.status(200).json(obtenerUsuarioAutenticado(req));
}

/** GET /api/auth/yo/perfil -> 200 con el Personal del usuario autenticado. */
export async function perfil(req: Request, res: Response) {
  const usuario = obtenerUsuarioAutenticado(req);
  return res.status(200).json(await authService.obtenerPerfil(usuario.id));
}

/** PUT /api/auth/yo/perfil -> 200 con el Personal actualizado (solo email y teléfono). */
export async function actualizarPerfil(req: Request, res: Response) {
  const usuario = obtenerUsuarioAutenticado(req);
  return res.status(200).json(await authService.actualizarPerfil(usuario.personalId, req.body));
}

/** PUT /api/auth/yo/preferencias -> 200 con las preferencias guardadas (tema y tamaño de letra). */
export async function actualizarPreferencias(req: Request, res: Response) {
  const usuario = obtenerUsuarioAutenticado(req);
  return res.status(200).json(await authService.actualizarPreferencias(usuario.id, req.body));
}

/** PUT /api/auth/yo/contrasenia -> 204. Exige la contraseña actual. */
export async function cambiarContrasenia(req: Request, res: Response) {
  const usuario = obtenerUsuarioAutenticado(req);
  await authService.cambiarContrasenia(usuario.id, req.body);
  return res.status(204).send();
}

/**
 * POST /api/auth/forgot-password -> 200 siempre, exista o no la cuenta. Se responde antes de
 * procesar para que tampoco el tiempo de respuesta delate cuáles existen.
 */
export function olvideContrasenia(req: Request, res: Response) {
  void recuperacionService
    .solicitarRecuperacion(req.body.email)
    .catch((error) => console.error("No se pudo procesar el pedido de recuperación", error));

  return res.status(200).json({
    mensaje: "Si el correo corresponde a una cuenta activa, vas a recibir un enlace para restablecer la contraseña.",
  });
}

/** POST /api/auth/reset-password -> 200 | 400 */
export async function restablecerContrasenia(req: Request, res: Response) {
  await recuperacionService.restablecerContrasenia(req.body.token, req.body.newPassword);
  return res.status(200).json({ mensaje: "Contraseña actualizada. Ya podés iniciar sesión." });
}
