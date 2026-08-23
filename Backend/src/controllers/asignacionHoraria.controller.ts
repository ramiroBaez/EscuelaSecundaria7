import { Request, Response } from "express";
import * as asignacionHorariaService from "../services/asignacionHoraria.service";

export async function getAll(req: Request, res: Response) {
  try {
    const asignacionesHorarias = await asignacionHorariaService.getAll();
    return res.json(asignacionesHorarias);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const asignacionHoraria = await asignacionHorariaService.getById(id);
    if (!asignacionHoraria) {
      return res.status(404).json({ error: "No encontrado" });
    }
    return res.json(asignacionHoraria);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function create(req: Request, res: Response) {
  try {
    const nuevo = await asignacionHorariaService.create(req.body);
    return res.status(201).json(nuevo);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const actualizado = await asignacionHorariaService.update(id, req.body);
    return res.json(actualizado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const eliminado = await asignacionHorariaService.remove(id);
    return res.json(eliminado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
