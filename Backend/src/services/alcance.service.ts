import { prisma } from "../config/prisma";
import { NoEncontradoError } from "../errors/app.error";
import type { UsuarioAutenticado } from "../types/auth.types";

/**
 * Alcance por fila de un usuario autenticado.
 *
 * `null` significa SIN restricción: el service no agrega ningún filtro. Un
 * array (aunque esté vacío) significa restringido exactamente a esos ids, y un
 * array vacío devuelve listados vacíos, que es lo correcto para alguien que
 * todavía no tiene ninguna asignación horaria cargada.
 *
 * Los permisos de `authorize()` deciden QUÉ operaciones puede hacer un usuario;
 * el alcance decide SOBRE QUÉ FILAS. Son capas independientes.
 */
export type Alcance = {
  /** Cursos donde el usuario tiene asignación horaria. */
  cursosIds: number[] | null;
  /** Cursadas que dicta o supervisa. */
  cursadasIds: number[] | null;
  /** DNI de los estudiantes alcanzados por esos cursos/cursadas. */
  estudiantesDni: number[] | null;
};

/** Alcance sin restricciones: Administrador, equipo de conducción y EMATP. */
export const ALCANCE_TOTAL: Alcance = {
  cursosIds: null,
  cursadasIds: null,
  estudiantesDni: null,
};

/**
 * Roles que ven el sistema completo, según la sección "Roles del sistema" de
 * matriz-permisos.md. Es una lista blanca: cualquier otro rol (Preceptor,
 * Docente, o uno creado a mano) queda restringido, así un rol nuevo nunca
 * obtiene alcance total por omisión.
 */
const ROLES_SIN_RESTRICCION = new Set([
  "Administrador",
  "Directivo",
  "Vicedirectivo",
  "Secretario",
  "Prosecretario",
  "EMATP",
]);

/** Fecha de hoy en formato ISO `YYYY-MM-DD`, en hora local. */
function hoyISO(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/**
 * Resuelve a qué filas llega el usuario, a partir de sus asignaciones horarias.
 *
 * - Preceptor: los cursos donde tiene asignación, todas las cursadas de esos
 *   cursos y los estudiantes matriculados en ellos.
 * - Profesor (rol "Docente"): las cursadas de los bloques horarios de sus
 *   asignaciones (de ahí sale qué curso y materia dicta), y los estudiantes
 *   inscriptos.
 *
 * Si el usuario tiene AMBOS roles, el alcance es la unión. Si tiene además un
 * rol sin restricción, gana ese: el acceso más amplio prevalece, igual que
 * ocurre con la unión de permisos.
 */
export async function resolverAlcance(usuario: UsuarioAutenticado): Promise<Alcance> {
  const tieneRolSinRestriccion = usuario.roles.some((rol) => ROLES_SIN_RESTRICCION.has(rol));

  if (tieneRolSinRestriccion) {
    return ALCANCE_TOTAL;
  }

  const esPreceptor = usuario.roles.includes("Preceptor");
  const esProfesor = usuario.roles.includes("Docente");

  // Solo cuentan las asignaciones vigentes: sin fecha de fin o que todavía no terminó.
  const hoy = hoyISO();

  const asignaciones = await prisma.asignacionHoraria.findMany({
    where: {
      personalId: usuario.personalId,
      OR: [{ fechaFin: null }, { fechaFin: { gte: hoy } }],
      tipoCargo: { in: [...(esPreceptor ? ["Preceptor" as const] : []), ...(esProfesor ? ["Profesor" as const] : [])] },
    },
    select: {
      tipoCargo: true,
      cursos: { select: { id: true } },
      bloquesHorarios: { select: { cursada: { select: { id: true, cursoId: true } } } },
    },
  });

  const cursosIds = new Set<number>();
  const cursadasIds = new Set<number>();

  // Preceptor: supervisa el curso entero, así que alcanza todas sus cursadas.
  const cursosDePreceptor = asignaciones
    .filter((asignacion) => asignacion.tipoCargo === "Preceptor")
    .flatMap((asignacion) => asignacion.cursos.map((curso) => curso.id));

  // Profesor: solo las cursadas de los bloques que dicta.
  const cursadasDeProfesor = asignaciones
    .filter((asignacion) => asignacion.tipoCargo === "Profesor")
    .flatMap((asignacion) => asignacion.bloquesHorarios.map((bloque) => bloque.cursada))
    .filter((cursada) => cursada !== null);

  for (const cursada of cursadasDeProfesor) {
    cursadasIds.add(cursada.id);
    cursosIds.add(cursada.cursoId);
  }

  for (const id of cursosDePreceptor) {
    cursosIds.add(id);
  }

  if (cursosDePreceptor.length > 0) {
    const cursadas = await prisma.cursada.findMany({
      where: { cursoId: { in: cursosDePreceptor }, cicloLectivo: { actual: true } },
      select: { id: true },
    });

    for (const cursada of cursadas) {
      cursadasIds.add(cursada.id);
    }
  }

  const estudiantesDni = new Set<number>();

  // Estudiantes matriculados en los cursos del preceptor durante el ciclo lectivo actual.
  if (cursosDePreceptor.length > 0) {
    const matriculas = await prisma.matricula.findMany({
      where: { cursoId: { in: cursosDePreceptor }, cicloLectivo: { actual: true } },
      select: { estudianteDni: true },
    });
    for (const matricula of matriculas) {
      estudiantesDni.add(matricula.estudianteDni);
    }
  }

  // Estudiantes inscriptos en las cursadas del profesor.
  if (cursadasIds.size > 0) {
    const inscripciones = await prisma.inscripcion.findMany({
      where: {
        OR: [
          { cursadaId: { in: [...cursadasIds] } },
          { cursadaIntensificacionId: { in: [...cursadasIds] } },
        ],
      },
      select: { estudianteDni: true },
    });
    for (const inscripcion of inscripciones) {
      estudiantesDni.add(inscripcion.estudianteDni);
    }
  }

  return {
    cursosIds: [...cursosIds],
    cursadasIds: [...cursadasIds],
    estudiantesDni: [...estudiantesDni],
  };
}

/**
 * Resuelve el alcance de la petición actual.
 *
 * Los controllers de los recursos acotados lo llaman y se lo pasan al service.
 */
export async function alcanceDe(usuario: UsuarioAutenticado | undefined): Promise<Alcance> {
  if (!usuario) return ALCANCE_TOTAL;
  return resolverAlcance(usuario);
}

// ─── Constructores de filtros ───────────────────────────────────────────────
// Devuelven un objeto vacío cuando no hay restricción, para poder esparcirlos
// dentro de cualquier `where` sin condicionales en cada service.

/** Filtra las filas que cuelgan de un Estudiante (por dni). */
export function filtroEstudianteDni(alcance: Alcance) {
  return alcance.estudiantesDni === null ? {} : { estudianteDni: { in: alcance.estudiantesDni } };
}

/** Filtra al propio Estudiante (su clave de negocio es el dni). */
export function filtroEstudiante(alcance: Alcance) {
  return alcance.estudiantesDni === null ? {} : { dni: { in: alcance.estudiantesDni } };
}

/** Filtra las filas que cuelgan de una Cursada. */
export function filtroCursada(alcance: Alcance) {
  return alcance.cursadasIds === null ? {} : { cursadaId: { in: alcance.cursadasIds } };
}

/** Filtra las filas que cuelgan de un Curso. */
export function filtroCurso(alcance: Alcance) {
  return alcance.cursosIds === null ? {} : { cursoId: { in: alcance.cursosIds } };
}

/**
 * Filtra las inscripciones: pertenecen a la cursada o, si es una intensificación,
 * a la cursada donde se intensifica (el profesor de esa cursada también la ve).
 */
export function filtroInscripcionPorCursada(alcance: Alcance) {
  return alcance.cursadasIds === null
    ? {}
    : {
        OR: [
          { cursadaId: { in: alcance.cursadasIds } },
          { cursadaIntensificacionId: { in: alcance.cursadasIds } },
        ],
      };
}

/** Filtra las cargas, que llegan a la cursada a través de su Inscripcion. */
export function filtroCargaPorCursada(alcance: Alcance) {
  return alcance.cursadasIds === null
    ? {}
    : { inscripcion: filtroInscripcionPorCursada(alcance) };
}

// ─── Verificaciones de alcance en altas y ediciones ─────────────────────────
// Los filtros de arriba cubren las lecturas; estas cubren las claves foráneas que
// llegan en el body de un POST/PUT, para que nadie cree o mueva una fila hacia
// algo que no puede ver. Responden 404, igual que las lecturas fuera de alcance.

/** Corta con 404 si la inscripción no existe o queda fuera del alcance. */
export async function asegurarInscripcionEnAlcance(
  inscripcionId: number,
  alcance: Alcance,
): Promise<void> {
  if (alcance.cursadasIds === null) return;

  const enAlcance = await prisma.inscripcion.findFirst({
    where: { id: inscripcionId, ...filtroInscripcionPorCursada(alcance) },
    select: { id: true },
  });

  if (!enAlcance) {
    throw new NoEncontradoError();
  }
}

/** Corta con 404 si el estudiante queda fuera del alcance. */
export function asegurarEstudianteEnAlcance(estudianteDni: number, alcance: Alcance): void {
  if (alcance.estudiantesDni !== null && !alcance.estudiantesDni.includes(estudianteDni)) {
    throw new NoEncontradoError();
  }
}
