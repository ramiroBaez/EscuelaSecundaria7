import { Request, Response } from "express";
import * as reportesService from "../services/reportes.service";
import * as envioReporteService from "../services/envioReporte.service";
import { obtenerUsuarioAutenticado } from "../middlewares/auth.middleware";
import { cicloQuerySchema } from "../validations/reportes.validation";

/** GET /api/reportes/totalizadora/:cursoId?cicloLectivoId= */
export async function totalizadora(req: Request, res: Response) {
  const cursoId = Number(req.params.cursoId);
  const { cicloLectivoId } = cicloQuerySchema.parse(req.query);
  return res.status(200).json(await reportesService.totalizadora(cursoId, cicloLectivoId));
}

/** GET /api/reportes/boletin/:dni?cicloLectivoId= */
export async function boletin(req: Request, res: Response) {
  const dni = Number(req.params.dni);
  const { cicloLectivoId } = cicloQuerySchema.parse(req.query);
  return res.status(200).json(await reportesService.boletin(dni, cicloLectivoId));
}

/** GET /api/reportes/certificado/:dni */
export async function certificado(req: Request, res: Response) {
  const dni = Number(req.params.dni);
  return res.status(200).json(await reportesService.certificado(dni));
}

/** GET /api/reportes/metricas?cicloLectivoId= */
export async function metricas(req: Request, res: Response) {
  const { cicloLectivoId } = cicloQuerySchema.parse(req.query);
  return res.status(200).json(await reportesService.metricas(cicloLectivoId));
}

/** POST /api/reportes/envios -> 202 { queued, skipped } | 400 | 404 | 409 */
export async function enviar(req: Request, res: Response) {
  const usuario = obtenerUsuarioAutenticado(req);
  return res.status(202).json(await envioReporteService.enviarReporte(usuario.id, req.body));
}
