import {Materia} from "../types/materia.types"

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

let nextId = 13;

export function getAll(nivel?: number): Materia[] {
  if (nivel === undefined) return materias;
  return materias.filter(materia => materia.nivel === nivel);
}

export function getById(id: number): Materia | undefined {
  return materias.find(materia => materia.id === id);
}

export function create(datos: Omit<Materia, 'id'>): Materia {
  const nuevaMateria: Materia = { ...datos, id: nextId++ };
  materias.push(nuevaMateria);
  return nuevaMateria;
}

export function update(id: number, datos: Omit<Materia, "id">): Materia | undefined {
  const i = materias.findIndex(materia => materia.id === id);
  if (i === -1) return undefined;
  materias[i] = { id, ...datos };
  return materias[i];
}

export function deactivate(id: number): Materia | undefined {
  const materia = materias.find(materia => materia.id === id);
  if (!materia) return undefined;
  materia.activo = false;
  return materia;
}