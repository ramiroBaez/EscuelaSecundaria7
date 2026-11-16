import { Request, Response } from "express";
import * as inscripcionService from "../services/inscripcion.service";
import { alcanceDe } from "../services/alcance.service";
import { puedeCorregirFueraDeTermino } from "../services/cargaReglas.service";

// Este recurso esta ACOTADO POR FILA: ademas del permiso que verifica
// `authorize` en el router, el service filtra por el alcance del usuario
// (los cursos del Preceptor, las cursadas del Profesor). Para los roles sin
// restriccion `alcanceDe` devuelve ALCANCE_TOTAL y no se agrega ningun filtro.

export async function getAll(req: Request, res: Response) {
  const alcance = await alcanceDe(req.usuario);
  const datos = await inscripcionService.getAll(alcance);
  return res.status(200).json(datos);
}

export async function getById(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  const dato = await inscripcionService.getById(id, alcance);
  return res.status(200).json(dato);
}

export async function create(req: Request, res: Response) {
  const creado = await inscripcionService.create(req.body);
  return res.status(201).json(creado);
}

export async function update(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  const actualizado = await inscripcionService.update(id, req.body, alcance, {
    puedeCorregir: puedeCorregirFueraDeTermino(req.usuario),
  });
  return res.status(200).json(actualizado);
}

/** PATCH /:id/nota-final -> carga la nota final; el estado lo calcula el back (Admin y Docente). */
export async function actualizarNotaFinal(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  const actualizada = await inscripcionService.registrarNotaFinal(id, req.body.notaFinal, alcance, {
    puedeCorregir: puedeCorregirFueraDeTermino(req.usuario),
  });
  return res.status(200).json(actualizada);
}

/** PATCH /:id -> baja lógica: la inscripción pasa a Discontinuo (HU-053). */
export async function darDeBaja(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  return res.status(200).json(await inscripcionService.darDeBaja(id, alcance));
}

/** PATCH /:id/reincorporar -> Discontinuo vuelve a Regular (HU-055). */
export async function reincorporar(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  return res.status(200).json(await inscripcionService.reincorporar(id, alcance));
}

export async function remove(req: Request, res: Response) {
  const id = Number(req.params.id);
  const alcance = await alcanceDe(req.usuario);
  const eliminado = await inscripcionService.remove(id, alcance);
  return res.status(200).json(eliminado);
}
