/**
 * Población inicial: la escuela en uso, con tres ciclos lectivos de historia.
 *
 * Se carga sola al levantar el proyecto con Docker (`docker:start`) si la base está vacía; también
 * con `npx prisma db seed`. No borra nada: si la base ya tiene datos, no hace nada.
 * Las fechas están situadas en diciembre de 2026 (períodos de carga abiertos hasta el 30/12).
 * Los datos son siempre los mismos en todas las máquinas.
 *
 * Los tests con DB usan otro juego de datos: `seed.pruebas.ts`.
 * Los correos de estudiantes y familias usan `example.com` (dominio reservado): no llegan a nadie.
 */
import bcrypt from "bcrypt";
import { env } from "../src/config/env";
import { prisma } from "../src/config/prisma";
import { CATALOGO_PERMISOS } from "../src/constants/permisos";
import { PERMISOS_POR_ROL } from "../src/constants/roles";
import type { Prisma } from "../src/generated/prisma/client";

const HOY = "2026-12-16";

// ─── Azar reproducible ───────────────────────────────────────────────────────
let semilla = 7;
const azar = () => {
  semilla = (semilla * 48271) % 2147483647;
  return semilla / 2147483647;
};
const entre = (min: number, max: number) => min + Math.floor(azar() * (max - min + 1));
const uno = <T>(lista: readonly T[]): T => lista[Math.floor(azar() * lista.length)];
const probable = (p: number) => azar() < p;
function mezclar<T>(lista: T[]): T[] {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// ─── Personas ────────────────────────────────────────────────────────────────
const MUJERES = ["Sofía", "Valentina", "Camila", "Martina", "Lucía", "Julieta", "Milagros", "Agustina", "Florencia", "Abril", "Rocío", "Micaela", "Catalina", "Emma", "Delfina", "Candela", "Morena", "Ailén", "Brisa", "Antonella", "Pilar", "Guadalupe", "Zoe", "Jazmín"];
const VARONES = ["Mateo", "Santiago", "Benjamín", "Joaquín", "Thiago", "Lautaro", "Bautista", "Tomás", "Franco", "Nicolás", "Agustín", "Facundo", "Ignacio", "Juan Cruz", "Valentín", "Lisandro", "Ezequiel", "Máximo", "Dylan", "Julián", "Ramiro", "Bruno", "Gael", "Luciano"];
const APELLIDOS = ["González", "Rodríguez", "Gómez", "Fernández", "López", "Díaz", "Martínez", "Pérez", "García", "Sánchez", "Romero", "Sosa", "Álvarez", "Torres", "Ruiz", "Ramírez", "Flores", "Acosta", "Benítez", "Medina", "Herrera", "Suárez", "Aguirre", "Giménez", "Gutiérrez", "Pereyra", "Rojas", "Molina", "Castro", "Ortiz", "Silva", "Núñez", "Luna", "Juárez", "Cabrera", "Ríos", "Morales", "Godoy", "Moreno", "Ferreyra", "Domínguez", "Carrizo", "Peralta", "Castillo", "Ledesma", "Quiroga", "Vega", "Vera", "Muñoz", "Ojeda", "Ponce", "Villalba", "Cardozo", "Navarro", "Coronel", "Vázquez", "Ramos", "Vargas", "Cáceres", "Arias"];
const CALLES = ["Calle 14", "Calle 7", "Calle 21", "Calle 130", "Calle 148", "Calle 47", "Av. Mitre", "Av. Vergara", "Av. Valentín Vergara", "Calle 15", "Calle 23", "Calle 134", "Calle 154", "Calle 9", "Av. 21", "Calle 112", "Calle 58", "Calle 32"];

const sinTildes = (texto: string) => texto.normalize("NFD").replace(/[^a-zA-Z ]/g, "").toLowerCase().replace(/\s+/g, "");

function cuil(dni: number, mujer: boolean): string {
  const prefijo = mujer ? 27 : 20;
  const digitos = `${prefijo}${String(dni).padStart(8, "0")}`;
  const suma = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((total, peso, i) => total + peso * Number(digitos[i]), 0);
  const verificador = 11 - (suma % 11);
  return `${prefijo}-${dni}-${verificador === 11 ? 0 : verificador === 10 ? 9 : verificador}`;
}

const telefono = () => `11${entre(20000000, 69999999)}`;
const fecha = (anio: number, mes: number, dia: number) => `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

function edad(fechaNacimiento: string): number {
  const anios = Number(HOY.slice(0, 4)) - Number(fechaNacimiento.slice(0, 4));
  return HOY.slice(5) >= fechaNacimiento.slice(5) ? anios : anios - 1;
}

// ─── Estructura institucional ────────────────────────────────────────────────
const CICLOS = [
  { id: 1, anio: 2024, fechaIni: "2024-03-01", fechaFin: "2025-02-28", actual: false },
  { id: 2, anio: 2025, fechaIni: "2025-03-01", fechaFin: "2026-02-28", actual: false },
  { id: 3, anio: 2026, fechaIni: "2026-03-02", fechaFin: "2027-02-28", actual: true },
];

const ORIENTACIONES = ["Ciencias Naturales", "Informática", "Ciencias Sociales", "Economía", "Arte"].map((nombre, i) => ({
  id: i + 1,
  nombre,
  activo: nombre !== "Arte",
}));

// Curso id = (nivel - 1) * 2 + división (1 = A, mañana; 2 = B, tarde).
const CURSOS: Prisma.CursoCreateManyInput[] = [1, 2, 3, 4, 5, 6].flatMap((nivel) =>
  (["A", "B"] as const).map((nombre, division) => ({
    id: (nivel - 1) * 2 + division + 1,
    nivel,
    nombre,
    turno: division === 0 ? ("Maniana" as const) : ("Tarde" as const),
    activo: true,
    orientacionId: nivel >= 4 ? division + 1 : null,
  })),
);
const idCurso = (nivel: number, division: number) => (nivel - 1) * 2 + division + 1;

const PLAN: Record<number, string[]> = {
  1: ["Prácticas del Lenguaje", "Matemática", "Ciencias Naturales", "Ciencias Sociales", "Inglés", "Educación Artística", "Educación Física", "Construcción de Ciudadanía"],
  2: ["Prácticas del Lenguaje", "Matemática", "Biología", "Historia", "Geografía", "Físico Química", "Inglés", "Educación Física"],
  3: ["Prácticas del Lenguaje", "Matemática", "Biología", "Historia", "Geografía", "Físico Química", "Inglés", "Educación Física"],
  4: ["Literatura", "Matemática", "Biología", "Historia", "Geografía", "Inglés", "Educación Física", "Introducción a la Física"],
  5: ["Literatura", "Matemática", "Historia", "Geografía", "Inglés", "Educación Física", "Política y Ciudadanía", "Química"],
  6: ["Literatura", "Matemática", "Inglés", "Educación Física", "Filosofía", "Trabajo y Ciudadanía", "Educación Artística", "Proyecto de Investigación"],
};

const MATERIAS: { id: number; nombre: string; nivel: number; activo: boolean }[] = [];
for (const nivel of [1, 2, 3, 4, 5, 6]) {
  for (const nombre of PLAN[nivel]) MATERIAS.push({ id: MATERIAS.length + 1, nombre, nivel, activo: true });
}
const TALLER_LECTURA = { id: MATERIAS.length + 1, nombre: "Taller de Lectura", nivel: 1, activo: true };
const TALLER_ROBOTICA = { id: MATERIAS.length + 2, nombre: "Taller de Robótica", nivel: 4, activo: true };
MATERIAS.push(TALLER_LECTURA, TALLER_ROBOTICA, { id: MATERIAS.length + 3, nombre: "Latín", nivel: 5, activo: false });

const AULAS = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: n, nombre: `Aula ${n}`, capacidad: 35, habilitada: true })),
  { id: 7, nombre: "Laboratorio de Informática", capacidad: 30, habilitada: true },
  { id: 8, nombre: "Biblioteca", capacidad: 40, habilitada: true },
  { id: 9, nombre: "SUM (en refacción)", capacidad: 60, habilitada: false },
];

const DIAS = ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes"] as const;
const FRANJAS = [
  [["07:45", "09:45"], ["10:00", "12:00"]],
  [["13:00", "15:00"], ["15:15", "17:15"]],
];

// ─── Personal ────────────────────────────────────────────────────────────────
// [usuario, nombre, apellido, dni, mujer, fechaIngreso, roles]. La contraseña es usuario + "2026".
type FilaPersonal = [string, string, string, number, boolean, string, string[] | null];
const PERSONAL: FilaPersonal[] = [
  ["adiaz", "Ana", "Díaz", 30123456, true, "2015-03-01", ["Administrador"]],
  ["cgomez", "Carlos", "Gómez", 32456789, false, "2017-08-15", ["Preceptor"]],
  ["mrodriguez", "María", "Rodríguez", 28987654, true, "2010-02-10", ["Secretario", "Vicedirectivo"]],
  ["lfernandez", "Luis", "Fernández", 35678123, false, "2019-04-22", ["Docente"]],
  ["spaz", "Silvina", "Paz", 33445566, true, "2021-09-01", ["Docente", "Preceptor"]],
  ["squiroga", "Silvia", "Quiroga", 30111222, true, "2016-03-01", ["Directivo"]],
  ["jmedina", "Jorge", "Medina", 27654321, false, "2012-11-03", ["Prosecretario"]],
  ["pnunez", "Patricia", "Núñez", 29876543, true, "2016-05-12", ["EMATP"]],
  ["vsosa", "Valeria", "Sosa", 33112233, true, "2021-06-01", ["Preceptor"]],
  ["nvega", "Natalia", "Vega", 38901567, true, "2024-02-01", ["Preceptor"]],
  ["mlucero", "Marcos", "Lucero", 34220981, false, "2022-03-01", ["Preceptor"]],
  ["ecorrea", "Elena", "Correa", 31876204, true, "2018-03-05", ["Preceptor"]],
  ["ralvarez", "Roberto", "Álvarez", 31456789, false, "2018-03-05", ["Docente"]],
  ["mtorres", "Marina", "Torres", 34567891, true, "2020-08-10", ["Docente"]],
  ["drios", "Diego", "Ríos", 40123456, false, "2023-02-20", ["Docente"]],
  ["gmolina", "Gustavo", "Molina", 25678345, false, "2014-03-01", ["Docente"]],
  ["lacosta", "Lucía", "Acosta", 36789234, true, "2022-03-02", ["Docente"]],
  ["cbenitez", "Camila", "Benítez", 37890456, true, "2024-06-20", ["Docente"]],
  ["hcastro", "Hugo", "Castro", 24567891, false, "2019-03-01", ["Docente"]],
  ["jherrera", "Julián", "Herrera", 23456912, false, "2022-03-01", ["Docente"]],
  ["vromero", "Verónica", "Romero", 29334871, true, "2017-03-01", ["Docente"]],
  ["pgimenez", "Pablo", "Giménez", 33781245, false, "2020-03-02", ["Docente"]],
  ["ldominguez", "Laura", "Domínguez", 32019457, true, "2019-03-01", ["Docente"]],
  ["sperez", "Sergio", "Pérez", 28114632, false, "2013-03-01", ["Docente"]],
  ["acardozo", "Andrea", "Cardozo", 35902318, true, "2021-03-01", ["Docente"]],
  ["fsilva", "Federico", "Silva", 37215604, false, "2023-03-01", ["Docente"]],
  ["ncabrera", "Noelia", "Cabrera", 36440127, true, "2022-08-01", ["Docente"]],
  ["ojuarez", "Omar", "Juárez", 26558903, false, "2015-03-01", null],
  ["fibanez", "Fernando", "Ibáñez", 26789012, false, "2011-04-18", ["Docente"]],
  // Ingresó este año: todavía no tiene usuario.
  ["tledesma", "Tomás", "Ledesma", 31222333, false, "2026-03-02", null],
];
const idPersonal = (usuario: string) => PERSONAL.findIndex((p) => p[0] === usuario) + 1;

const DOCENTES_DE: Record<string, string[]> = {
  "Matemática": ["lfernandez", "ralvarez", "gmolina"],
  "Prácticas del Lenguaje": ["spaz", "mtorres", "vromero"],
  "Literatura": ["mtorres", "vromero", "spaz"],
  "Inglés": ["ldominguez", "acardozo"],
  "Educación Física": ["pgimenez", "fsilva"],
  "Educación Artística": ["ncabrera", "acardozo"],
  "Ciencias Naturales": ["drios", "lacosta"],
  "Biología": ["drios", "lacosta"],
  "Físico Química": ["gmolina", "lacosta", "sperez"],
  "Química": ["sperez", "lacosta"],
  "Introducción a la Física": ["sperez", "gmolina"],
  "Proyecto de Investigación": ["sperez", "cbenitez"],
  "Taller de Lectura": ["vromero", "mtorres"],
  "Taller de Robótica": ["sperez", "fsilva"],
};
const DOCENTES_DE_SOCIALES = ["hcastro", "jherrera", "cbenitez"];
const SUPLENCIAS = DOCENTES_DE_SOCIALES;

// Cursos de cada preceptor, como [nivel, división].
const PRECEPTORES: Record<string, [number, number][]> = {
  cgomez: [[1, 0], [6, 0]],
  spaz: [[1, 1]],
  vsosa: [[3, 0], [4, 0]],
  nvega: [[2, 1], [4, 1]],
  mlucero: [[2, 0], [5, 0]],
  ecorrea: [[3, 1], [5, 1], [6, 1]],
};

// ─── Cursadas ────────────────────────────────────────────────────────────────
const cursadas: Prisma.CursadaCreateManyInput[] = [];
const bloques: Prisma.BloqueHorarioCreateManyInput[] = [];
const cursadaDe = new Map<string, number>();
const claveCursada = (ciclo: number, cursoId: number, materiaId: number) => `${ciclo}-${cursoId}-${materiaId}`;
const buscarCursada = (ciclo: number, cursoId: number, materiaId: number) => cursadaDe.get(claveCursada(ciclo, cursoId, materiaId))!;
const materiaDeCursada = (id: number) => cursadas[id - 1].materiaId;

function agregarCursada(datos: Omit<Prisma.CursadaCreateManyInput, "id">, dia: (typeof DIAS)[number], horaIni: string, horaFin: string) {
  const id = cursadas.length + 1;
  cursadas.push({ id, ...datos });
  bloques.push({ id: bloques.length + 1, cursadaId: id, dia, horaIni, horaFin });
  cursadaDe.set(claveCursada(datos.cicloLectivoId, datos.cursoId, datos.materiaId), id);
}

for (const ciclo of CICLOS) {
  for (const curso of CURSOS) {
    const division = curso.turno === "Maniana" ? 0 : 1;
    MATERIAS.filter((m) => m.nivel === curso.nivel && m.id < TALLER_LECTURA.id).forEach((materia, i) => {
      // 8 materias en las 10 franjas de la semana del curso, corridas según el nivel.
      const franja = (i + curso.nivel) % 10;
      const [horaIni, horaFin] = FRANJAS[division][Math.floor(franja / 5)];
      agregarCursada(
        {
          cantidadClases: 32,
          tipo: "Curricular",
          cursoId: curso.id!,
          materiaId: materia.id,
          aulaId: curso.nivel,
          cicloLectivoId: ciclo.id,
        },
        DIAS[franja % 5],
        horaIni,
        horaFin,
      );
    });
  }
  agregarCursada({ cantidadClases: 16, tipo: "Extracurricular", cursoId: 1, materiaId: TALLER_LECTURA.id, aulaId: 8, cicloLectivoId: ciclo.id }, "Viernes", "13:00", "15:00");
  agregarCursada({ cantidadClases: 16, tipo: "Extracurricular", cursoId: 7, materiaId: TALLER_ROBOTICA.id, aulaId: 7, cicloLectivoId: ciclo.id }, "Viernes", "08:00", "10:00");
}

// Reparto de las cursadas del ciclo actual sin que un docente tenga dos a la misma hora.
const bloquesDe = new Map<string, number[]>();
const ocupado = new Set<string>();
for (const bloque of bloques) {
  const cursada = cursadas[bloque.cursadaId! - 1];
  if (cursada.cicloLectivoId !== 3) continue;
  const materia = MATERIAS[cursada.materiaId - 1].nombre;
  const candidatos = [...(DOCENTES_DE[materia] ?? DOCENTES_DE_SOCIALES), ...SUPLENCIAS, "ojuarez"];
  const libres = candidatos.filter((u) => !ocupado.has(`${u}-${bloque.dia}-${bloque.horaIni}`));
  if (libres.length === 0) continue;
  // Entre los de la materia, el que menos carga tiene.
  const propios = libres.filter((u) => (DOCENTES_DE[materia] ?? DOCENTES_DE_SOCIALES).includes(u));
  const elegido = (propios.length ? propios : libres).sort((a, b) => (bloquesDe.get(a)?.length ?? 0) - (bloquesDe.get(b)?.length ?? 0))[0];
  ocupado.add(`${elegido}-${bloque.dia}-${bloque.horaIni}`);
  bloquesDe.set(elegido, [...(bloquesDe.get(elegido) ?? []), bloque.id!]);
}

// ─── Períodos de carga ───────────────────────────────────────────────────────
const periodos: Prisma.PeriodoCargaCreateManyInput[] = [];
function periodo(ciclo: number, descripcion: string, tipo: "Numerica" | "Valorativa" | "Intensificacion", fechaIni: string, fechaFin: string) {
  const id = periodos.length + 1;
  periodos.push({ id, cicloLectivoId: ciclo, descripcion, tipo, fechaIni, fechaFin });
  return id;
}
const periodosDe = CICLOS.map(({ id, anio }) => ({
  informe1: periodo(id, "1er Informe valorativo", "Valorativa", `${anio}-05-04`, `${anio}-05-15`),
  cuatri1: periodo(id, "1er Cuatrimestre", "Numerica", `${anio}-07-06`, `${anio}-07-17`),
  agosto: periodo(id, "Intensificación de Agosto", "Intensificacion", `${anio}-08-03`, `${anio}-08-14`),
  informe2: periodo(id, "2do Informe valorativo", "Valorativa", `${anio}-09-28`, `${anio}-10-09`),
  cuatri2: periodo(id, "2do Cuatrimestre", "Numerica", `${anio}-11-23`, id === 3 ? "2026-12-30" : `${anio}-12-04`),
  informe3: periodo(id, "Informe final", "Valorativa", `${anio}-12-07`, id === 3 ? "2026-12-30" : `${anio}-12-18`),
  diciembre: periodo(id, "Intensificación de Diciembre", "Intensificacion", `${anio}-12-07`, id === 3 ? "2026-12-30" : `${anio}-12-18`),
}));

// ─── Estudiantes ─────────────────────────────────────────────────────────────
type Perfil = "bueno" | "regular" | "flojo";
type Situacion = "cursa" | "libre" | "egresado2025" | "egresado2024" | "desertor" | "baja" | "nuevo";
interface Alumno {
  dni: number;
  nivel: number;
  division: number;
  situacion: Situacion;
  perfil: Perfil;
}

const estudiantes: Prisma.EstudianteCreateManyInput[] = [];
const domicilios: Prisma.DomicilioCreateManyInput[] = [];
const contactos: Prisma.ContactoEmergenciaCreateManyInput[] = [];
const alumnos: Alumno[] = [];
const dnisUsados = new Set<number>(PERSONAL.map((p) => p[3]));
const nombresUsados = new Set<string>();
const direccionesUsadas = new Set<string>();

function dniLibre(desde: number, hasta: number): number {
  let dni = entre(desde, hasta);
  while (dnisUsados.has(dni)) dni = entre(desde, hasta);
  dnisUsados.add(dni);
  return dni;
}

function nuevoDomicilio(): number {
  let calle: string;
  let numero: number;
  do {
    calle = uno(CALLES);
    numero = entre(100, 4900);
  } while (direccionesUsadas.has(`${calle}|${numero}`));
  direccionesUsadas.add(`${calle}|${numero}`);
  domicilios.push({ id: domicilios.length + 1, calle, numero });
  return domicilios.length;
}

function contacto(estudianteDni: number, apellido: string, mujer: boolean) {
  const nombre = uno(mujer ? ["Carolina", "Mariela", "Silvana", "Romina", "Natalia", "Gabriela", "Paola", "Lorena", "Vanesa", "Daniela"] : ["Javier", "Diego", "Sebastián", "Maximiliano", "Ariel", "Leandro", "Cristian", "Gastón", "Walter", "Emiliano"]);
  const dni = dniLibre(25000000, 39000000);
  contactos.push({
    estudianteDni,
    activo: true,
    nombre,
    apellido,
    dni,
    cuil: cuil(dni, mujer),
    email: `${sinTildes(nombre)}.${sinTildes(apellido)}${dni % 100}@example.com`,
    telefono: telefono(),
  });
}

let hermano: { apellido: string; domicilioId: number } | null = null;
function crearAlumno(nivel: number, division: number, situacion: Situacion) {
  const mujer = probable(0.5);
  const comparte = hermano && probable(0.5);
  let nombre: string;
  let apellido: string;
  do {
    nombre = uno(mujer ? MUJERES : VARONES);
    apellido = comparte ? hermano!.apellido : uno(APELLIDOS);
  } while (nombresUsados.has(`${nombre} ${apellido}`));
  nombresUsados.add(`${nombre} ${apellido}`);

  // En 1° año nacieron en 2013/14; los egresados, antes que los de 6°.
  const atraso = situacion === "egresado2025" ? 1 : situacion === "egresado2024" ? 2 : 0;
  const nacimiento = fecha(2014 - (nivel - 1) - atraso, entre(1, 12), entre(1, 28));
  const base = 50200000 - (2014 - Number(nacimiento.slice(0, 4))) * 900000;
  const dni = dniLibre(base, base + 850000);
  const domicilioId = comparte ? hermano!.domicilioId : nuevoDomicilio();
  hermano = probable(0.12) ? { apellido, domicilioId } : null;

  const estado = situacion.startsWith("egresado") ? "Egresado" : situacion === "libre" ? "Libre" : situacion === "desertor" || situacion === "baja" ? "Desertor" : "Regular";
  estudiantes.push({
    activo: situacion !== "baja",
    nombre,
    apellido,
    dni,
    cuil: cuil(dni, mujer),
    email: `${sinTildes(nombre)}.${sinTildes(apellido)}${dni % 1000}@example.com`,
    telefono: telefono(),
    folio: entre(1, 480),
    libro: entre(1, 18),
    estado,
    fechaNacimiento: nacimiento,
    edad: edad(nacimiento),
    nacionalidad: probable(0.9) ? "Argentina" : uno(["Paraguaya", "Boliviana", "Uruguaya", "Peruana"]),
    domicilioId,
  });
  contacto(dni, apellido, probable(0.7));
  if (probable(0.6)) contacto(dni, uno(APELLIDOS), probable(0.5));

  const tirada = azar();
  const perfil: Perfil = situacion === "libre" || tirada < 0.1 ? "flojo" : tirada < 0.32 ? "regular" : "bueno";
  alumnos.push({ dni, nivel, division, situacion, perfil });
}

for (const nivel of [1, 2, 3, 4, 5, 6]) {
  for (const division of [0, 1]) {
    const cantidad = entre(14, 18);
    for (let i = 0; i < cantidad; i++) crearAlumno(nivel, division, "cursa");
  }
}
for (const [nivel, division] of [[2, 1], [3, 0], [4, 1], [5, 0]]) crearAlumno(nivel, division, "libre");
for (const division of [0, 1]) {
  for (let i = 0; i < 12; i++) crearAlumno(6, division, "egresado2025");
  for (let i = 0; i < 8; i++) crearAlumno(6, division, "egresado2024");
}
for (const nivel of [3, 4, 4, 5]) crearAlumno(nivel, entre(0, 1), "desertor");
crearAlumno(3, 0, "baja");
// Recién inscriptos, todavía sin matrícula.
for (let i = 0; i < 4; i++) crearAlumno(1, i % 2, "nuevo");

// ─── Trayectorias ────────────────────────────────────────────────────────────
const matriculas: Prisma.MatriculaCreateManyInput[] = [];
const inscripciones: (Prisma.InscripcionCreateManyInput & { id: number })[] = [];
const numericas: Prisma.CargaNumericaCreateManyInput[] = [];
const valorativas: Prisma.CargaValorativaCreateManyInput[] = [];
const intensificaciones: Prisma.CargaIntensificacionCreateManyInput[] = [];

const nota = (perfil: Perfil, aprueba: boolean) => (aprueba ? (perfil === "bueno" ? entre(7, 10) : entre(7, 8)) : entre(3, 6));
const valoracion = (perfil: Perfil, aprueba: boolean) => (!aprueba ? "TED" : perfil === "bueno" && probable(0.8) ? "TEA" : "TEP");
const faltasDePeriodo = (perfil: Perfil) => (perfil === "bueno" ? (probable(0.35) ? 1 : 0) : entre(0, perfil === "regular" ? 1 : 2));

function inscribir(datos: Omit<Prisma.InscripcionCreateManyInput, "id">) {
  const id = inscripciones.length + 1;
  inscripciones.push({ id, ...datos });
  return inscripciones[id - 1];
}

/** Las cursadas que todavía no cerraron las notas finales. */
const sinCerrar = new Set<number>([...(bloquesDe.get("lfernandez") ?? []), ...(bloquesDe.get("spaz") ?? [])].map((b) => bloques[b - 1].cursadaId!));
for (const cursada of cursadas) if (cursada.cicloLectivoId === 3 && cursada.id! % 4 === 0) sinCerrar.add(cursada.id!);

/** Una materia cursada de punta a punta. `cerrada` = ya tiene (o no) las notas del último período. */
function cursar(alumno: Alumno, ciclo: number, cursadaId: number) {
  const p = periodosDe[ciclo - 1];
  const actual = ciclo === 3;
  const libre = alumno.situacion === "libre" && actual;
  const aprueba = !probable(alumno.perfil === "bueno" ? 0.005 : alumno.perfil === "regular" ? 0.08 : 0.3) && !libre;
  const cerrada = !actual || !sinCerrar.has(cursadaId);

  const inscripcion = inscribir({
    estudianteDni: alumno.dni,
    cursadaId,
    tipo: "Normal",
    cursadaIntensificacionId: null,
    estado: libre ? "Libre" : "Regular",
    fecha: fecha(CICLOS[ciclo - 1].anio, 3, entre(3, 13)),
    notaFinal: null,
  });

  const notas: number[] = [];
  const cargarNumerica = (periodoCargaId: number, inasistencias: number) => {
    // Si desaprueba, la nota baja queda en el último cuatrimestre que haya.
    const calificacion = nota(alumno.perfil, aprueba || periodoCargaId === p.cuatri1);
    notas.push(calificacion);
    numericas.push({ inscripcionId: inscripcion.id, periodoCargaId, calificacion, inasistencias });
  };
  const cargarValorativa = (periodoCargaId: number) =>
    valorativas.push({
      inscripcionId: inscripcion.id,
      periodoCargaId,
      calificacion: valoracion(alumno.perfil, aprueba),
      inasistencias: faltasDePeriodo(alumno.perfil),
    });

  if (actual) {
    cargarValorativa(p.informe1);
    cargarNumerica(p.cuatri1, libre ? entre(10, 13) : faltasDePeriodo(alumno.perfil));
    cargarValorativa(p.informe2);
  } else {
    cargarNumerica(p.cuatri1, faltasDePeriodo(alumno.perfil));
    cargarValorativa(p.informe2);
  }
  if (!cerrada || libre) return inscripcion;

  cargarNumerica(p.cuatri2, faltasDePeriodo(alumno.perfil));
  if (actual) cargarValorativa(p.informe3);
  const promedio = Math.round(notas.reduce((a, b) => a + b, 0) / notas.length);
  inscripcion.notaFinal = aprueba ? Math.max(7, promedio) : Math.min(6, promedio);
  inscripcion.estado = aprueba ? "Aprobada" : "Desaprobado";
  return inscripcion;
}

const materiasDelNivel = (nivel: number) => MATERIAS.filter((m) => m.nivel === nivel && m.id < TALLER_LECTURA.id);
const matricular = (alumno: Alumno, ciclo: number, nivel: number) =>
  matriculas.push({
    estudianteDni: alumno.dni,
    cursoId: idCurso(nivel, alumno.division),
    cicloLectivoId: ciclo,
    fecha: fecha(CICLOS[ciclo - 1].anio, 3, entre(2, 6)),
  });

/** Materias adeudadas por los egresados, para las mesas de examen. */
const adeudadas: { dni: number; inscripcion: (typeof inscripciones)[number]; materiaId: number; desde: number }[] = [];

for (const alumno of alumnos) {
  if (alumno.situacion === "nuevo") continue;

  const historia: [number, number][] = // [ciclo, nivel]
    alumno.situacion === "egresado2025" ? [[1, 5], [2, 6]]
    : alumno.situacion === "egresado2024" ? [[1, 6]]
    : alumno.situacion === "desertor" || alumno.situacion === "baja" ? [[1, alumno.nivel - 2], [2, alumno.nivel - 1]]
    : [[1, alumno.nivel - 2], [2, alumno.nivel - 1], [3, alumno.nivel]];

  const egresado = alumno.situacion.startsWith("egresado");
  // Algunos egresados quedaron debiendo: son los que rinden en las mesas.
  if (egresado && probable(0.45)) alumno.perfil = "flojo";

  const pendientes: number[] = [];
  for (const [ciclo, nivel] of historia) {
    if (nivel < 1) continue;
    matricular(alumno, ciclo, nivel);
    for (const materia of materiasDelNivel(nivel)) {
      const inscripcion = cursar(alumno, ciclo, buscarCursada(ciclo, idCurso(nivel, alumno.division), materia.id));
      if (inscripcion.estado !== "Desaprobado") continue;
      if (egresado) {
        adeudadas.push({ dni: alumno.dni, inscripcion, materiaId: materia.id, desde: ciclo });
      } else if (ciclo === 2) {
        pendientes.push(materia.id);
      } else if (ciclo === 1) {
        // Lo que desaprobó en 2024 lo aprobó intensificando en diciembre.
        inscripcion.estado = "Aprobada";
        inscripcion.notaFinal = 7;
      }
    }
  }

  // Previas del año anterior: se intensifican o recuperan a contraturno.
  if (alumno.situacion !== "cursa") continue;
  const contraturno = 1 - alumno.division;
  pendientes.slice(0, 3).forEach((materiaId, i) => {
    const anterior = alumno.nivel - 1;
    const actual = buscarCursada(3, idCurso(anterior, contraturno), materiaId);
    if (i === 2) {
      const recupera = inscribir({ estudianteDni: alumno.dni, cursadaId: actual, tipo: "Recupera", cursadaIntensificacionId: null, estado: "Regular", fecha: "2026-03-16", notaFinal: null });
      numericas.push({ inscripcionId: recupera.id, periodoCargaId: periodosDe[2].cuatri1, calificacion: entre(6, 8), inasistencias: entre(0, 2) });
      return;
    }
    const intensifica = inscribir({
      estudianteDni: alumno.dni,
      cursadaId: buscarCursada(2, idCurso(anterior, contraturno), materiaId),
      tipo: "Intensifica",
      cursadaIntensificacionId: actual,
      estado: "Regular",
      fecha: "2026-03-16",
      notaFinal: null,
    });
    // La mitad aprobó en agosto; el resto espera la de diciembre (período abierto).
    if (i === 0 && probable(0.6)) {
      const calificacionFinal = entre(4, 8);
      intensificaciones.push({ inscripcionId: intensifica.id, periodoCargaId: periodosDe[2].agosto, calificacionFinal });
      intensifica.estado = "Aprobada";
      intensifica.notaFinal = calificacionFinal;
    }
  });
}

// Talleres extracurriculares del ciclo actual.
const inscriptosTaller = (nivel: number, materiaId: number, cursoId: number, cuantos: number) => {
  const cursadaId = buscarCursada(3, cursoId, materiaId);
  const grupo = mezclar(alumnos.filter((a) => a.situacion === "cursa" && a.nivel === nivel && a.division === 1)).slice(0, cuantos);
  grupo.forEach((a, i) =>
    inscribir({ estudianteDni: a.dni, cursadaId, tipo: i < 2 ? "Oyente" : "Normal", cursadaIntensificacionId: null, estado: "Regular", fecha: "2026-03-20", notaFinal: null }),
  );
};
inscriptosTaller(1, TALLER_LECTURA.id, 1, 9);
inscriptosTaller(4, TALLER_ROBOTICA.id, 7, 10);

// ─── Asistencia institucional ────────────────────────────────────────────────
function diasHabiles(desde: string, hasta: string): string[] {
  const feriados = new Set(["2026-03-24", "2026-04-02", "2026-04-03", "2026-05-01", "2026-05-25", "2026-06-15", "2026-07-09", "2026-08-17", "2026-10-12", "2026-11-23", "2026-12-07", "2026-12-08"]);
  const dias: string[] = [];
  for (const d = new Date(`${desde}T12:00:00Z`); d.toISOString().slice(0, 10) <= hasta; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const receso = iso >= "2026-07-20" && iso <= "2026-07-31";
    if (d.getUTCDay() % 6 !== 0 && !feriados.has(iso) && !receso) dias.push(iso);
  }
  return dias;
}

// La lista de hoy todavía no se pasó.
const DIAS_DE_CLASE = diasHabiles("2026-03-02", "2026-12-15");
const RECIENTES = DIAS_DE_CLASE.filter((d) => d >= "2026-11-24");
const asistencias: Prisma.AsistenciaInstitucionalCreateManyInput[] = [];
let cercaDelLimite = 3;

for (const alumno of alumnos) {
  if (alumno.situacion !== "cursa" && alumno.situacion !== "libre") continue;
  const libre = alumno.situacion === "libre";
  const alLimite = !libre && alumno.perfil === "flojo" && cercaDelLimite-- > 0;
  const faltas = libre ? entre(31, 36) : alLimite ? entre(25, 27) : alumno.perfil === "bueno" ? entre(1, 8) : entre(6, 16);
  const conFalta = new Set<string>();
  for (const dia of mezclar([...DIAS_DE_CLASE]).slice(0, faltas)) {
    conFalta.add(dia);
    const tipo = libre || alLimite || probable(0.7) ? ("FaltaCompleta" as const) : ("MediaFalta" as const);
    asistencias.push({ estudianteDni: alumno.dni, fecha: dia, tipo, justificada: !libre && !alLimite && probable(0.3) });
  }
  for (const dia of RECIENTES) {
    if (!conFalta.has(dia)) asistencias.push({ estudianteDni: alumno.dni, fecha: dia, tipo: "AsistenciaCompleta", justificada: false });
  }
}

// ─── Mesas de examen ─────────────────────────────────────────────────────────
const mesas: Prisma.MesasDeExamenCreateManyInput[] = [];
const inscripcionesMesa: Prisma.InscripcionMesaCreateManyInput[] = [];
const rendidas = new Set<object>();

// Materias con más adeudados primero: cada una tiene mesa en cada turno de examen.
const materiasConDeuda = [...new Set(adeudadas.map((a) => a.materiaId))].sort(
  (a, b) => adeudadas.filter((x) => x.materiaId === b).length - adeudadas.filter((x) => x.materiaId === a).length,
);

function turnoDeMesas(ciclo: number, fechas: string[], materias: number[], rendida: boolean) {
  materias.forEach((materiaId, i) => {
    const nombre = MATERIAS[materiaId - 1].nombre;
    const docentes = DOCENTES_DE[nombre] ?? DOCENTES_DE_SOCIALES;
    const id = mesas.length + 1;
    const dia = fechas[i % fechas.length];
    mesas.push({ id, materiaId, personalId: idPersonal(docentes[i % docentes.length]), cicloLectivoId: ciclo, fecha: dia, hora: ["08:00", "10:00", "13:00"][Math.floor(i / fechas.length) % 3], cupo: 15 });

    for (const deuda of adeudadas.filter((a) => a.materiaId === materiaId && a.desde <= ciclo && !rendidas.has(a))) {
      if (inscripcionesMesa.filter((m) => m.mesaId === id).length >= 12 || !probable(0.65)) continue;
      const mismaFecha = inscripcionesMesa.filter((m) => m.estudianteDni === deuda.dni && mesas[m.mesaId - 1].fecha === dia);
      if (mismaFecha.length >= 3) continue;
      const asistio = rendida && probable(0.85);
      // En las mesas de esta quincena quedan algunas notas sin cargar.
      const calificacion = asistio && !(dia > "2026-12-01" && probable(0.4)) ? entre(2, 9) : null;
      inscripcionesMesa.push({ mesaId: id, estudianteDni: deuda.dni, fechaInscripcion: rendida ? `${dia.slice(0, 8)}01` : "2026-12-10", nota: calificacion, asistio });
      if (calificacion !== null && calificacion >= 4) {
        deuda.inscripcion.estado = "Aprobada";
        deuda.inscripcion.notaFinal = calificacion;
        rendidas.add(deuda);
      }
    }
  });
}

turnoDeMesas(1, ["2024-12-16", "2024-12-17"], materiasConDeuda.slice(0, 4), true);
turnoDeMesas(2, ["2025-07-14", "2025-07-15"], materiasConDeuda.slice(0, 4), true);
turnoDeMesas(2, ["2025-12-15", "2025-12-16"], materiasConDeuda.slice(2, 8), true);
turnoDeMesas(3, ["2026-07-13", "2026-07-14"], materiasConDeuda.slice(0, 4), true);
turnoDeMesas(3, ["2026-12-09", "2026-12-10"], materiasConDeuda.slice(0, 6), true);
turnoDeMesas(3, ["2026-12-21", "2026-12-22"], materiasConDeuda.slice(0, 6), false);
turnoDeMesas(3, ["2027-02-17", "2027-02-18"], materiasConDeuda.slice(2, 8), false);

// ─── Inserción ───────────────────────────────────────────────────────────────
/** Tablas cuyos ids se asignan acá. */
const TABLAS = [
  "Aula", "BloqueHorario", "CicloLectivo", "Cursada", "Curso", "Domicilio", "Inscripcion", "Materia",
  "MesasDeExamen", "Orientacion", "PeriodoCarga", "Personal",
];

async function main() {
  if ((await prisma.personal.count()) > 0 || (await prisma.estudiante.count()) > 0) {
    console.log("La base ya tiene datos: no se carga la población inicial.");
    return;
  }

  await prisma.aula.createMany({ data: AULAS });
  await prisma.cicloLectivo.createMany({ data: CICLOS.map(({ anio: _anio, ...ciclo }) => ciclo) });
  await prisma.orientacion.createMany({ data: ORIENTACIONES });
  await prisma.materia.createMany({ data: MATERIAS });
  await prisma.curso.createMany({ data: CURSOS });
  await prisma.domicilio.createMany({ data: domicilios });
  await prisma.estudiante.createMany({ data: estudiantes });
  await prisma.personal.createMany({
    data: PERSONAL.map(([usuario, nombre, apellido, dni, mujer, fechaIngreso], i) => ({
      id: i + 1,
      activo: usuario !== "fibanez",
      nombre,
      apellido,
      dni,
      cuil: cuil(dni, mujer),
      email: `${usuario}@ees7.edu.ar`,
      telefono: telefono(),
      fechaIngreso,
    })),
  });

  await prisma.permiso.createMany({ data: CATALOGO_PERMISOS });
  for (const [nombre, codigos] of Object.entries(PERMISOS_POR_ROL)) {
    await prisma.rol.create({ data: { nombre, permisos: { connect: codigos.map((codigo) => ({ codigo })) } } });
  }
  for (const [usuario, , , , , , roles] of PERSONAL) {
    if (!roles) continue;
    await prisma.usuario.create({
      data: {
        activo: usuario !== "fibanez",
        contrasenia: await bcrypt.hash(`${usuario}2026`, env.BCRYPT_ROUNDS),
        personal: { connect: { id: idPersonal(usuario) } },
        roles: { connect: roles.map((nombre) => ({ nombre })) },
      },
    });
  }

  await prisma.cursada.createMany({ data: cursadas });
  await prisma.bloqueHorario.createMany({ data: bloques });
  await prisma.periodoCarga.createMany({ data: periodos });
  await prisma.contactoEmergencia.createMany({ data: contactos });
  await prisma.matricula.createMany({ data: matriculas });
  await prisma.asistenciaInstitucional.createMany({ data: asistencias });
  await prisma.inscripcion.createMany({ data: inscripciones });
  await prisma.cargaNumerica.createMany({ data: numericas });
  await prisma.cargaValorativa.createMany({ data: valorativas });
  await prisma.cargaIntensificacion.createMany({ data: intensificaciones });
  await prisma.mesasDeExamen.createMany({ data: mesas });
  await prisma.inscripcionMesa.createMany({ data: inscripcionesMesa });

  // ── Cargos ─────────────────────────────────────────────────────────────────
  type Cargo = Prisma.AsignacionHorariaUncheckedCreateInput["tipoCargo"];
  type Revista = Prisma.AsignacionHorariaUncheckedCreateInput["situacionRevista"];
  const asignar = (usuario: string, tipoCargo: Cargo, situacionRevista: Revista, extra: { bloques?: number[]; cursos?: number[]; fechaIni?: string; fechaFin?: string; titularId?: number } = {}) =>
    prisma.asignacionHoraria.create({
      data: {
        tipoCargo,
        situacionRevista,
        fechaIni: extra.fechaIni ?? PERSONAL[idPersonal(usuario) - 1][5],
        fechaFin: extra.fechaFin ?? null,
        personal: { connect: { id: idPersonal(usuario) } },
        bloquesHorarios: { connect: (extra.bloques ?? []).map((id) => ({ id })) },
        cursos: { connect: (extra.cursos ?? []).map((id) => ({ id })) },
        ...(extra.titularId ? { titular: { connect: { id: extra.titularId } } } : {}),
      },
    });

  await asignar("adiaz", "Directivo", "Titular");
  await asignar("squiroga", "Directivo", "Titular");
  await asignar("mrodriguez", "Secretario", "Titular");
  await asignar("mrodriguez", "Vicedirectivo", "Suplente", { fechaIni: "2022-03-01" });
  await asignar("jmedina", "Prosecretario", "Titular");
  await asignar("pnunez", "EMATP", "Titular");
  for (const [usuario, cursos] of Object.entries(PRECEPTORES)) {
    await asignar(usuario, "Preceptor", "Titular", { cursos: cursos.map(([nivel, division]) => idCurso(nivel, division)) });
  }
  const revistas: Revista[] = ["Titular", "Titular", "Provisional", "TitularInterino"];
  const cargoDe = new Map<string, number>();
  let i = 0;
  for (const [usuario, propios] of bloquesDe) {
    const { id } = await asignar(usuario, "Profesor", revistas[i++ % revistas.length], { bloques: propios });
    cargoDe.set(usuario, id);
  }
  // Licencia con suplente vigente, y un docente que ya no trabaja en la escuela.
  await asignar("ojuarez", "Profesor", "Suplente", {
    bloques: (bloquesDe.get("drios") ?? []).slice(0, 3),
    fechaIni: "2026-11-02",
    fechaFin: "2026-12-30",
    titularId: cargoDe.get("drios"),
  });
  await asignar("fibanez", "Profesor", "Titular", { fechaFin: "2025-02-28" });

  // Los ids se cargaron a mano: las secuencias tienen que seguir desde el máximo.
  for (const tabla of TABLAS) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${tabla}"', 'id'), COALESCE((SELECT MAX(id) FROM "${tabla}"), 0) + 1, false)`,
    );
  }

  console.log({
    estudiantes: estudiantes.length,
    personal: PERSONAL.length,
    cursadas: cursadas.length,
    inscripciones: inscripciones.length,
    cargas: numericas.length + valorativas.length + intensificaciones.length,
    asistencias: asistencias.length,
    mesas: mesas.length,
    inscripcionesMesa: inscripcionesMesa.length,
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
