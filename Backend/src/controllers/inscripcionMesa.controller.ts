import { Request, Response } from "express";
import * as inscripcionMesaService from "../services/inscripcionMesa.service";

export async function getAll(req: Request, res: Response) {
  try {
    const inscripciones = await inscripcionMesaService.getAll();
    return res.json(inscripciones);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const inscripcion = await inscripcionMesaService.getById(id);
    if (!inscripcion) {
      return res.status(404).json({ error: "No encontrado" });
    }
    return res.json(inscripcion);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function create(req: Request, res: Response) {
  try {
    const nuevo = await inscripcionMesaService.create(req.body);
    return res.status(201).json(nuevo);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function update(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const actualizado = await inscripcionMesaService.update(id, req.body);
    return res.json(actualizado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const eliminado = await inscripcionMesaService.remove(id);
    return res.json(eliminado);
  } catch (error) {
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
