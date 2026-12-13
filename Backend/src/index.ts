import app from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { recalcularEstadoDeTodos } from "./services/estadoEstudiante.service";
import { iniciarMailWorker } from "./workers/mail.worker";
import { generadorDeReporte } from "./services/reporteArchivo.service";

const servidor = app.listen(env.PORT, () => {
  console.log(`Servidor en http://localhost:${env.PORT}`);

  // Al arrancar se recalculan los estados de los estudiantes: toma los ciclos que cerraron por fecha.
  recalcularEstadoDeTodos()
    .then((cambiaron) => console.log(`Estados de estudiantes recalculados (${cambiaron} cambiaron)`))
    .catch((error) => console.error("No se pudieron recalcular los estados de los estudiantes", error));
});

const mailWorker = iniciarMailWorker({ reporte: generadorDeReporte });

// Apagado limpio: no se corta un correo a medio enviar.
let apagando = false;
async function apagar(senial: NodeJS.Signals): Promise<void> {
  if (apagando) return;
  apagando = true;
  console.log(`${senial}: cerrando la API…`);

  const cerrado = new Promise<void>((resolve) => servidor.close(() => resolve()));
  await mailWorker?.detener();
  await cerrado;
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGTERM", apagar);
process.on("SIGINT", apagar);
