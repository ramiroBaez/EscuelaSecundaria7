import express from "express";

const app = express();
const PORT = 3000;

app.get("/", (_req, res) => {
  res.json({ mensaje: "API de la Escuela de Educación Secundaria N°7" });
});

interface Materia {
  id: number;
  nombre: string;
  nivel: number;
  activo: boolean;
}

const materias: Materia[] = [
  { "id": 1,  "nombre": "Matemática",             "nivel": 1, "activo": true },
  { "id": 2,  "nombre": "Lengua y Literatura",     "nivel": 1, "activo": true },
  { "id": 3,  "nombre": "Biología",                "nivel": 1, "activo": true },
  { "id": 4,  "nombre": "Historia",                "nivel": 2, "activo": true },
  { "id": 5,  "nombre": "Geografía",               "nivel": 2, "activo": true },
  { "id": 6,  "nombre": "Física",                  "nivel": 2, "activo": true },
  { "id": 7,  "nombre": "Química",                 "nivel": 3, "activo": true },
  { "id": 8,  "nombre": "Educación Ciudadana",     "nivel": 3, "activo": true },
  { "id": 9,  "nombre": "Inglés",                  "nivel": 3, "activo": true },
  { "id": 10, "nombre": "Economía",                "nivel": 4, "activo": true },
  { "id": 11, "nombre": "Filosofía",               "nivel": 5, "activo": true },
  { "id": 12, "nombre": "Psicología",              "nivel": 6, "activo": true }
]

app.get("/estructura-institucional/materias", (_req, res) => {
    res.json(materias);
})

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});