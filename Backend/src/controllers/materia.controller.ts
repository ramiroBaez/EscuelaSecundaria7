import {Request, Response} from "express"
import * as materiaService from "../services/materia.service"

export function getAll(req: Request, res: Response) {
    const { nivel } = req.query;

    const nivelParsed = nivel !== undefined ? Number(nivel) : undefined;

    const materias = materiaService.getAll(nivelParsed);
    
    return res.json(materias);
} 
