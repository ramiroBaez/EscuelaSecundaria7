import type { boletin as obtenerBoletin } from "../../services/reportes.service";
import { crearPdf, fechaLocalISO, formatFecha, nombreCicloLectivo } from "./comun";

export type DatosBoletin = Awaited<ReturnType<typeof obtenerBoletin>>;

/** "1° Trimestre" → "1°T" (igual que en la pantalla). */
function abreviarPeriodo(descripcion: string): string {
  const partes = descripcion.trim().split(/\s+/);
  const numero = partes[0]?.match(/\d+/)?.[0] ?? "";
  return `${numero}°${(partes.at(-1)?.charAt(0) ?? "").toUpperCase()}`;
}

const celda = (valor: number | string | null | undefined) => String(valor ?? "—");

export function boletinPdf(datos: DatosBoletin, fecha: Date): Promise<Buffer> {
  const { estudiante, cicloLectivo, curso, periodos, materias, asistencia } = datos;
  const titulo = `Boletín — Ciclo lectivo ${nombreCicloLectivo(cicloLectivo)}`;

  return crearPdf({ titulo, fecha, apaisado: true }, (doc) => {
    doc.text(`Estudiante: ${estudiante.apellido}, ${estudiante.nombre}`);
    doc.text(`DNI: ${estudiante.dni}`);
    doc.text(`Curso: ${curso ? `${curso.nivel}° ${curso.nombre}` : "Sin matrícula en este ciclo"}`);
    doc.text(`Libro ${estudiante.libro} · Folio ${estudiante.folio}`);
    doc.moveDown();

    if (materias.length === 0) {
      doc.text("El estudiante no tiene inscripciones en este ciclo lectivo.");
    } else {
      doc.table({
        columnStyles: ["*", ...periodos.map(() => 36), 48, 80, 40],
        data: [
          ["Materia", ...periodos.map((p) => abreviarPeriodo(p.descripcion)), "Nota final", "Estado", "Inasist."],
          ...materias.map((materia) => [
            materia.intensificacion ? `${materia.materia} (intensificación)` : materia.materia,
            ...periodos.map((p) => celda(materia.notas[p.id]?.calificacion)),
            celda(materia.notaFinal),
            materia.estado,
            String(materia.inasistencias),
          ]),
        ],
      });
    }

    doc.moveDown();
    doc.text(
      `Asistencia institucional del ciclo: ${asistencia.faltasCompletas} faltas completas, ` +
        `${asistencia.mediasFaltas} medias faltas (${asistencia.justificadas} justificadas).`,
      doc.page.margins.left,
    );
    doc.moveDown().text(`Emitido el ${formatFecha(fechaLocalISO(fecha))}`, { align: "right" });
  });
}
