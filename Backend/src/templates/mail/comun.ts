/** Escapa datos que vienen de la base antes de meterlos en el HTML de un correo. */
export function escaparHtml(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Marco institucional. Los estilos van en línea: muchos clientes de correo ignoran `<style>`. */
export function plantillaInstitucional(contenidoHtml: string): string {
  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;color:#1f2937">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:8px;padding:24px;line-height:1.5">
      <p style="margin:0 0 16px;font-weight:bold">Esc. de Educ. Secundaria N°7 "Ernesto Che Guevara"</p>
      ${contenidoHtml}
    </div>
  </body>
</html>`;
}
