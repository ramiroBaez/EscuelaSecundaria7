import { Request, Response } from "express";
import * as cursoService from "../services/curso.service";
import * as misRecursosService from "../services/misRecursos.service";
import { misRecursosQuerySchema } from "../validations/common.validation";

export async function getAll(req: Request, res: Response) {
  const datos = await cursoService.getAll();
  return res.status(200).json(datos);
}

/** GET /mios?cicloLectivoId= -> solo lo del usuario autenticado. */
export async function mios(req: Request, res: Response) {
  const { cicloLectivoId } = misRecursosQuerySchema.parse(req.query);
  return res.status(200).json(await misRecursosService.misCursos(req.usuario!, cicloLectivoId));
}

export async function getById(req: Request, res: Response) {
  const id = Number(req.params.id);
  const dato = await cursoService.getById(id);
  return res.status(200).json(dato);
}

export async function create(req: Request, res: Response) {
  const creado = await cursoService.create(req.body);
  return res.status(201).json(creado);
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);
  const actualizado = await cursoService.update(id, req.body);
  return res.status(200).json(actualizado);
}

/** PATCH /:id -> baja logica. Exige el mismo permiso que Editar. */
export async function desactivar(req: Request, res: Response) {
  const id = Number(req.params.id);
  const desactivado = await cursoService.desactivar(id);
  return res.status(200).json(desactivado);
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  const eliminado = await cursoService.remove(id);
  return res.status(200).json(eliminado);
}
