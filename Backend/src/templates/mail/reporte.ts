import { escaparHtml, plantillaInstitucional } from "./comun";

interface DatosCorreoReporte {
  contacto: string;
  estudiante: string;
  reporte: string;
}

export function correoDeReporte({ contacto, estudiante, reporte }: DatosCorreoReporte) {
  const aviso = "Recibís este correo porque figurás como contacto de emergencia del/de la estudiante.";

  return {
    subject: `${reporte} de ${estudiante}`,
    html: plantillaInstitucional(`
      <p>Hola ${escaparHtml(contacto)}:</p>
      <p>Te enviamos adjunto el documento <strong>${escaparHtml(reporte)}</strong> de <strong>${escaparHtml(estudiante)}</strong>.</p>
      <p style="color:#6b7280;font-size:13px">${aviso} Si hay algún error, avisá en la escuela.</p>`),
    text: `Hola ${contacto}:

Te enviamos adjunto el documento "${reporte}" de ${estudiante}.

${aviso} Si hay algún error, avisá en la escuela.`,
  };
}
