import express from "express";

const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ mensaje: "API de la Escuela de Educación Secundaria N°7" });
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});