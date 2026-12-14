import { Request, Response } from "express";
import type { ZodType } from "zod";
import { construirLibro, MIME_XLSX } from "../exports/excel/construirLibro";
import type { Exportador } from "../exports/excel/tipos";
import { obtenerUsuarioAutenticado } from "../middlewares/auth.middleware";
import { alcanceDe } from "../services/alcance.service";

/** GET /api/exportaciones/* -> 200 `.xlsx` como adjunto. */
export function exportar<Filtros>(esquema: ZodType<Filtros>, exportador: Exportador<Filtros>) {
  return async (req: Request, res: Response) => {
    const usuario = obtenerUsuarioAutenticado(req);
    const filtros = esquema.parse(req.query);
    // Todo lo que puede fallar ocurre antes de enviar las cabeceras.
    const libro = await exportador(filtros, { usuario, alcance: await alcanceDe(usuario), fecha: new Date() });
    const workbook = construirLibro(libro);

    res.attachment(libro.nombreArchivo);
    res.type(MIME_XLSX);
    await workbook.xlsx.write(res);
    res.end();
  };
}
