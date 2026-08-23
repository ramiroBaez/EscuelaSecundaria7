import { Request, Response } from "express";
import * as matriculaService from "../services/matricula.service";

export async function getAll(req: Request, res: Response) {
  try {
    const matriculas = await matriculaService.getAll();
    return res.json(matriculas);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const matricula = await matriculaService.getById(id);
    if (!matricula) {
      return res.status(404).json({ error: "No encontrado" });
    }
    return res.json(matricula);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function create(req: Request, res: Response) {
  try {
    const nuevo = await matriculaService.create(req.body);
    return res.status(201).json(nuevo);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const actualizado = await matriculaService.update(id, req.body);
    return res.json(actualizado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const eliminado = await matriculaService.remove(id);
    return res.json(eliminado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
