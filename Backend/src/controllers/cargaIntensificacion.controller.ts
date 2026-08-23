import { Request, Response } from "express";
import * as cargaIntensificacionService from "../services/cargaIntensificacion.service";

export async function getAll(req: Request, res: Response) {
  try {
    const cargas = await cargaIntensificacionService.getAll();
    return res.json(cargas);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const carga = await cargaIntensificacionService.getById(id);
    if (!carga) {
      return res.status(404).json({ error: "No encontrado" });
    }
    return res.json(carga);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function create(req: Request, res: Response) {
  try {
    const nuevo = await cargaIntensificacionService.create(req.body);
    return res.status(201).json(nuevo);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const actualizado = await cargaIntensificacionService.update(id, req.body);
    return res.json(actualizado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const eliminado = await cargaIntensificacionService.remove(id);
    return res.json(eliminado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
