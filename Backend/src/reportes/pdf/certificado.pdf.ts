import type { certificado as obtenerCertificado } from "../../services/reportes.service";
import { crearPdf, fechaLocalISO, formatFecha, nombreCicloLectivo } from "./comun";

export type DatosCertificado = Awaited<ReturnType<typeof obtenerCertificado>>;
export type TipoCertificado = "regular" | "analitico";

export const TITULOS: Record<TipoCertificado, string> = {
  regular: "Certificado de Alumno Regular",
  analitico: "Constancia de Analítico en Trámite",
};

/** El texto es el mismo que muestra `CertificadoModal` en el frontend: cambiar ambos juntos. */
export function certificadoPdf(tipo: TipoCertificado, datos: DatosCertificado, fecha: Date): Promise<Buffer> {
  const { estudiante, curso, cicloActual, materiasAprobadas, materiasPendientes, adeudaMaterias } = datos;
  const persona =
    `${estudiante.apellido}, ${estudiante.nombre}, DNI ${estudiante.dni} ` +
    `(libro ${estudiante.libro}, folio ${estudiante.folio})`;

  return crearPdf({ titulo: TITULOS[tipo], fecha }, (doc) => {
    doc.text(formatFecha(fechaLocalISO(fecha)), { align: "right" }).moveDown();
    doc.fontSize(11);

    if (tipo === "regular") {
      const nombreCurso = curso ? `${curso.nivel}° ${curso.nombre}` : "—";
      const ciclo = cicloActual ? ` en el ciclo lectivo ${nombreCicloLectivo(cicloActual)}` : "";
      doc.text(
        `Se deja constancia de que ${persona}, es alumno/a regular de ${nombreCurso} de este ` +
          `establecimiento${ciclo}. Se extiende la presente a pedido del/de la interesado/a, para ser ` +
          "presentada ante quien corresponda.",
        { align: "justify" },
      );
    } else {
      const pendientes =
        materiasPendientes > 0 ? ` y ${materiasPendientes} pendientes de aprobación` : "";
      doc.text(
        `Se deja constancia de que ${persona}, tiene en trámite su certificado analítico. ` +
          `A la fecha tiene aprobadas ${materiasAprobadas.length} materias${pendientes}.`,
        { align: "justify" },
      );
      if (estudiante.estado === "Egresado") {
        doc.moveDown().text(
          adeudaMaterias
            ? "El/la estudiante egresó adeudando materias: el título se emite una vez aprobadas."
            : "El/la estudiante egresó sin adeudar materias.",
        );
      }
      if (materiasAprobadas.length > 0) {
        doc.moveDown().fontSize(10).table({
          columnStyles: ["*", 40, 50, 60],
          data: [
            ["Materia", "Año", "Ciclo", "Nota final"],
            ...materiasAprobadas.map((m) => [m.materia, `${m.nivel}°`, m.cicloLectivo, String(m.notaFinal ?? "—")]),
          ],
        });
      }
    }

    doc.moveDown(6).fontSize(10).text("______________________", doc.page.margins.left, doc.y, { align: "center" });
    doc.text("Firma y sello", { align: "center" });
  });
}
