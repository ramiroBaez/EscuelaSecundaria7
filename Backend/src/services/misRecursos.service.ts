import { NoAutorizadoError } from "../errors/app.error";
import type { UsuarioAutenticado } from "../types/auth.types";
import { asignacionesVigentes } from "./alcance.service";
import * as cursadaService from "./cursada.service";
import * as cursoService from "./curso.service";

/**
 * "Mis Cursadas" y "Mis Cursos": lo que el usuario autenticado tiene a cargo. A
 * diferencia del alcance por fila, los roles de conducción no amplían el
 * resultado; solo el Administrador ve todo. Cada cargo cuenta si además se tiene
 * su rol.
 */
const SIN_PERMISO = "No tenés permiso para realizar esta acción";

const delCiclo = (cicloLectivoId?: number) =>
  cicloLectivoId ? { cicloLectivoId } : { cicloLectivo: { actual: true } };

const esAdministrador = (usuario: UsuarioAutenticado) => usuario.roles.includes("Administrador");

/** Cursadas de los bloques que dicta como Profesor. */
const idsDeCursadas = (asignaciones: Awaited<ReturnType<typeof asignacionesVigentes>>) =>
  asignaciones
    .filter((a) => a.tipoCargo === "Profesor")
    .flatMap((a) => a.bloquesHorarios.flatMap((bloque) => bloque.cursada?.id ?? []));

export async function misCursadas(usuario: UsuarioAutenticado, cicloLectivoId?: number) {
  if (esAdministrador(usuario)) {
    return cursadaService.getAll(delCiclo(cicloLectivoId));
  }
  if (!usuario.roles.includes("Docente")) {
    throw new NoAutorizadoError(SIN_PERMISO);
  }

  const asignaciones = await asignacionesVigentes(usuario.personalId, ["Profesor"]);
  return cursadaService.getAll({ ...delCiclo(cicloLectivoId), id: { in: idsDeCursadas(asignaciones) } });
}

export async function misCursos(usuario: UsuarioAutenticado, cicloLectivoId?: number) {
  if (esAdministrador(usuario)) {
    return cursoService.getAll({ activo: true });
  }

  const tipos = [
    ...(usuario.roles.includes("Preceptor") ? ["Preceptor" as const] : []),
    ...(usuario.roles.includes("Docente") ? ["Profesor" as const] : []),
  ];
  if (tipos.length === 0) {
    throw new NoAutorizadoError(SIN_PERMISO);
  }

  const asignaciones = await asignacionesVigentes(usuario.personalId, tipos);
  const supervisados = asignaciones
    .filter((a) => a.tipoCargo === "Preceptor")
    .flatMap((a) => a.cursos.map((curso) => curso.id));

  return cursoService.getAll({
    activo: true,
    OR: [
      { id: { in: supervisados } },
      { cursadas: { some: { ...delCiclo(cicloLectivoId), id: { in: idsDeCursadas(asignaciones) } } } },
    ],
  });
}
