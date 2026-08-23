import { Request, Response } from "express";
import * as rolService from "../services/rol.service";

export async function getAll(req: Request, res: Response) {
  try {
    const roles = await rolService.getAll();
    return res.json(roles);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const rol = await rolService.getById(id);
    if (!rol) {
      return res.status(404).json({ error: "No encontrado" });
    }
    return res.json(rol);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function create(req: Request, res: Response) {
  try {
    const nuevo = await rolService.create(req.body);
    return res.status(201).json(nuevo);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const actualizado = await rolService.update(id, req.body);
    return res.json(actualizado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const eliminado = await rolService.remove(id);
    return res.json(eliminado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
