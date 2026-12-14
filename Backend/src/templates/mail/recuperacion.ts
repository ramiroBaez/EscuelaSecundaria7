import { escaparHtml, plantillaInstitucional } from "./comun";

export function correoDeRecuperacion({ nombre, enlace, minutos }: { nombre: string; enlace: string; minutos: number }) {
  const vencimiento = `El enlace vence en ${minutos} minutos y sirve una sola vez.`;
  const aviso =
    "Si no pediste este cambio, ignorá este correo: tu contraseña sigue siendo la misma. No compartas el enlace con nadie.";

  return {
    subject: "Restablecer tu contraseña",
    html: plantillaInstitucional(`
      <p>Hola ${escaparHtml(nombre)}:</p>
      <p>Pediste restablecer la contraseña de tu cuenta del sistema.</p>
      <p><a href="${escaparHtml(enlace)}" style="display:inline-block;padding:12px 20px;background:#1f2937;color:#ffffff;border-radius:6px;text-decoration:none">Elegir una contraseña nueva</a></p>
      <p>${vencimiento}</p>
      <p style="color:#6b7280;font-size:13px">${aviso}</p>`),
    text: `Hola ${nombre}:

Pediste restablecer la contraseña de tu cuenta del sistema. Abrí este enlace para elegir una nueva:

${enlace}

${vencimiento}

${aviso}`,
  };
}
