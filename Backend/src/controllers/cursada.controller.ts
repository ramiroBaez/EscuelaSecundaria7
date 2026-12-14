import { Request, Response } from "express";
import * as cursadaService from "../services/cursada.service";
import * as misRecursosService from "../services/misRecursos.service";
import { misRecursosQuerySchema } from "../validations/common.validation";
import { alcanceDe } from "../services/alcance.service";

export async function getAll(req: Request, res: Response) {
  const datos = await cursadaService.getAll();
  return res.status(200).json(datos);
}

/** GET /mias?cicloLectivoId= -> solo lo del usuario autenticado. */
export async function mias(req: Request, res: Response) {
  const { cicloLectivoId } = misRecursosQuerySchema.parse(req.query);
  return res.status(200).json(await misRecursosService.misCursadas(req.usuario!, cicloLectivoId));
}

export async function getById(req: Request, res: Response) {
  const id = Number(req.params.id);
  const dato = await cursadaService.getById(id);
  return res.status(200).json(dato);
}

export async function create(req: Request, res: Response) {
  const creado = await cursadaService.create(req.body);
  return res.status(201).json(creado);
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);
  const actualizado = await cursadaService.update(id, req.body);
  return res.status(200).json(actualizado);
}

/** PATCH /:id/cantidad-clases -> actualiza solo la cantidad de clases (Admin y Docente). */
export async function actualizarCantidadClases(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  const actualizada = await cursadaService.actualizarCantidadClases(
    id,
    req.body.cantidadClases,
    alcance,
  );
  return res.status(200).json(actualizada);
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  const eliminado = await cursadaService.remove(id);
  return res.status(200).json(eliminado);
}
