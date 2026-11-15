import { Request, Response } from "express";
import * as reportesService from "../services/reportes.service";
import { cicloQuerySchema } from "../validations/reportes.validation";

/** GET /api/reportes/totalizadora/:cursoId?cicloLectivoId= */
export async function totalizadora(req: Request, res: Response) {
  const cursoId = Number(req.params.cursoId);
  const { cicloLectivoId } = cicloQuerySchema.parse(req.query);
  return res.status(200).json(await reportesService.totalizadora(cursoId, cicloLectivoId));
}
