import { Request, Response } from "express";
import * as asistenciaInstitucionalService from "../services/asistenciaInstitucional.service";

export async function getAll(req: Request, res: Response) {
  try {
    const asistencias = await asistenciaInstitucionalService.getAll();
    return res.json(asistencias);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const asistencia = await asistenciaInstitucionalService.getById(id);
    if (!asistencia) {
      return res.status(404).json({ error: "No encontrado" });
    }
    return res.json(asistencia);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function create(req: Request, res: Response) {
  try {
    const nuevo = await asistenciaInstitucionalService.create(req.body);
    return res.status(201).json(nuevo);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const actualizado = await asistenciaInstitucionalService.update(id, req.body);
    return res.json(actualizado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const eliminado = await asistenciaInstitucionalService.remove(id);
    return res.json(eliminado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
