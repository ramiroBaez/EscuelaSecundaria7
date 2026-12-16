import { ConflictoError } from "../errors/app.error";
import { boletinPdf } from "../reportes/pdf/boletin.pdf";
import { certificadoPdf, TITULOS } from "../reportes/pdf/certificado.pdf";
import { nombreCicloLectivo } from "../reportes/pdf/comun";
import type { GeneradorDeAdjunto } from "../types/mail.types";
import { referenciaDeReporteSchema, type TipoReporte } from "../validations/envioReporte.validation";
import { boletin, certificado } from "./reportes.service";

export interface ArchivoDeReporte {
  filename: string;
  /** Cómo se lo nombra en el correo. */
  nombre: string;
  estudiante: { nombre: string; apellido: string };
  pdf: Buffer;
}

const nombreDeArchivo = (partes: string[]) =>
  `${partes.join(" ").replace(/[^\p{L}\p{N} -]/gu, "").trim().replace(/\s+/g, "-")}.pdf`;

/** Genera el PDF de un reporte a partir de los mismos datos que muestra la pantalla. */
export async function generarReporte(
  tipo: TipoReporte,
  dni: number,
  cicloLectivoId: number | null,
  fecha: Date,
): Promise<ArchivoDeReporte> {
  if (tipo === "boletin") {
    const datos = await boletin(dni, cicloLectivoId ?? undefined);
    const nombre = `Boletín ${nombreCicloLectivo(datos.cicloLectivo)}`;
    return {
      nombre,
      estudiante: datos.estudiante,
      filename: nombreDeArchivo([nombre, datos.estudiante.apellido, datos.estudiante.nombre]),
      pdf: await boletinPdf(datos, fecha),
    };
  }

  const datos = await certificado(dni);
  if (tipo === "regular" && !datos.esRegular) {
    throw new ConflictoError("No corresponde el certificado: el estudiante no es alumno regular");
  }
  if (tipo === "analitico" && !datos.puedeAnalitico) {
    throw new ConflictoError(
      "No corresponde la constancia de analítico: es solo para egresados y matriculados en 6° año",
    );
  }
  return {
    nombre: TITULOS[tipo],
    estudiante: datos.estudiante,
    filename: nombreDeArchivo([TITULOS[tipo], datos.estudiante.apellido, datos.estudiante.nombre]),
    pdf: await certificadoPdf(tipo, datos, fecha),
  };
}

/** Lo usa el worker de correo para armar el adjunto de una referencia `reporte`. */
export const generadorDeReporte: GeneradorDeAdjunto = async (referencia, fecha) => {
  const { tipo, dni, cicloLectivoId } = referenciaDeReporteSchema.parse(referencia);
  return (await generarReporte(tipo, dni, cicloLectivoId, fecha)).pdf;
};
