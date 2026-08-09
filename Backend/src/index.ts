import express from "express";
import materiaRoutes from "./routes/materia.routes";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use("/api/materias", materiaRoutes);

app.get("/api", (_req, res) => {
  res.json({ mensaje: "API de la Escuela de Educación Secundaria N°7" });
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});