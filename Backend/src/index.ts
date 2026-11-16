import app from "./app";
import { env } from "./config/env";
import { recalcularEstadoDeTodos } from "./services/estadoEstudiante.service";

app.listen(env.PORT, () => {
  console.log(`Servidor en http://localhost:${env.PORT}`);

  // Al arrancar se recalculan los estados de los estudiantes: toma los ciclos que cerraron por fecha.
  recalcularEstadoDeTodos()
    .then((cambiaron) => console.log(`Estados de estudiantes recalculados (${cambiaron} cambiaron)`))
    .catch((error) => console.error("No se pudieron recalcular los estados de los estudiantes", error));
});
