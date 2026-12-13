import PDFDocument from "pdfkit";

export type Documento = InstanceType<typeof PDFDocument>;

/** `YYYY-MM-DD` → `DD/MM/YYYY`. */
export function formatFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${anio}`;
}

/** Fecha de calendario en Argentina (el contenedor corre en UTC). */
export function fechaLocalISO(fecha: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(fecha);
}

export function nombreCicloLectivo({ fechaIni, fechaFin }: { fechaIni: string; fechaFin: string }): string {
  const [desde, hasta] = [fechaIni.slice(0, 4), fechaFin.slice(0, 4)];
  return desde === hasta ? desde : `${desde}-${hasta}`;
}

/**
 * Arma un PDF en memoria con el encabezado institucional. La misma `fecha` y los mismos datos
 * dan exactamente los mismos bytes.
 */
export function crearPdf(
  { titulo, fecha, apaisado = false }: { titulo: string; fecha: Date; apaisado?: boolean },
  dibujar: (doc: Documento) => void,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: apaisado ? "landscape" : "portrait",
      margin: 48,
      info: { Title: titulo, CreationDate: fecha },
    });
    const partes: Buffer[] = [];
    doc.on("data", (parte: Buffer) => partes.push(parte));
    doc.on("end", () => resolve(Buffer.concat(partes)));
    doc.on("error", reject);

    try {
      doc.font("Helvetica-Bold").fontSize(14).text("Esc. de Educ. Secundaria N°7", { align: "center" });
      doc.fontSize(12).text('"Ernesto Che Guevara"', { align: "center" });
      doc.moveDown(0.5).font("Helvetica").text(titulo, { align: "center" });
      doc.moveDown(1.5).fontSize(10);
      dibujar(doc);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
