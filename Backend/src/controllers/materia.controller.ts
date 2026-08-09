import {Request, Response} from "express"
import * as materiaService from "../services/materia.service"

export function getAll(req: Request, res: Response) {
    const { nivel } = req.query;

    const nivelParsed = nivel !== undefined ? Number(nivel) : undefined;

    const materias = materiaService.getAll(nivelParsed);
    
    return res.json(materias);
} 

export function getById(req: Request, res: Response) {
    const { id } = req.params;
    const idParsed = Number(id);

    const materia = materiaService.getById(idParsed);

    if (!materia) {
        return res.status(404).json({ message: "Materia not found" });
    }

    return res.json(materia);
}

export function create(req: Request, res: Response) {
    const nuevaMateria = materiaService.create(req.body);
    return res.status(201).json(nuevaMateria);
}

export function update(req: Request, res: Response) {
    const id = Number (req.params.id);
    const updatedMateria = materiaService.update(id, req.body);

    if (!updatedMateria) {
        return res.status(404).json({ message: "Materia not found" });
    }

    return res.json(updatedMateria);
}

export function deactivate(req: Request, res: Response) {
    const id = Number(req.params.id);
    const deactivatedMateria = materiaService.deactivate(id);

    if (!deactivatedMateria) {
        return res.status(404).json({ message: "Materia not found" });
    }

    return res.json(deactivatedMateria);
}