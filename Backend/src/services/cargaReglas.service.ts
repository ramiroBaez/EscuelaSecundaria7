import { prisma } from "../config/prisma";
import { ConflictoError, SolicitudInvalidaError } from "../errors/app.error";
import { hoyISO } from "../utils/fechas";
import { PERMISOS } from "../constants/permisos";
import type { UsuarioAutenticado } from "../types/auth.types";

type TipoCarga = "Numerica" | "Valorativa" | "Intensificacion";

/**
 * Corregir una carga con el período ya cerrado: lo hacen la conducción y el Administrador
 * (los que editan inscripciones). El Docente edita sus cargas solo con el período abierto.
 */
export function puedeCorregirFueraDeTermino(usuario: UsuarioAutenticado | undefined): boolean {
  return usuario?.permisos.includes(PERMISOS.INSCRIPCIONES.editar) ?? false;
}

/**
 * Reglas de dominio comunes a las tres cargas (numérica, valorativa e intensificación):
 *
 * - La inscripción no es de Oyente (HU-051), está Regular o Libre y el estudiante está activo.
 * - El período tiene que ser del mismo tipo que la carga.
 * - El período es del ciclo lectivo de la cursada donde se carga: la de la inscripción
 *   o, en una intensificación, la cursada donde se intensifica.
 * - Con `verificarVentana`, hoy tiene que caer dentro de las fechas del período (el período
 *   abierto). Se exige al crear y cuando edita un Docente; la conducción y el Administrador
 *   pueden corregir fuera de término.
 * - Las inasistencias del período no pueden superar la cantidad de clases dictadas.
 */
export async function validarCarga(
  inscripcionId: number,
  periodoCargaId: number,
  tipo: TipoCarga,
  { verificarVentana, inasistencias }: { verificarVentana: boolean; inasistencias?: number | null },
): Promise<void> {
  const [periodo, inscripcion] = await Promise.all([
    prisma.periodoCarga.findUnique({ where: { id: periodoCargaId } }),
    prisma.inscripcion.findUnique({
      where: { id: inscripcionId },
      include: { cursada: true, cursadaIntensificacion: true, estudiante: true },
    }),
  ]);

  if (!periodo) {
    throw new SolicitudInvalidaError("El período de carga no existe");
  }

  if (!inscripcion) {
    throw new SolicitudInvalidaError("La inscripción no existe");
  }

  if (inscripcion.tipo === "Oyente") {
    throw new ConflictoError("Los oyentes no tienen calificaciones");
  }

  if (inscripcion.estado !== "Regular" && inscripcion.estado !== "Libre") {
    throw new ConflictoError(
      `La inscripción está ${inscripcion.estado}: no admite nuevas cargas`,
    );
  }

  if (!inscripcion.estudiante.activo) {
    throw new ConflictoError("El estudiante está dado de baja: no admite nuevas cargas");
  }

  if (periodo.tipo !== tipo) {
    throw new SolicitudInvalidaError(
      `El período "${periodo.descripcion}" es de tipo ${periodo.tipo}: no admite cargas de tipo ${tipo}`,
    );
  }

  let cursada = inscripcion.cursada;

  if (tipo === "Intensificacion") {
    if (!inscripcion.cursadaIntensificacion) {
      throw new SolicitudInvalidaError("La inscripción no es de intensificación");
    }
    cursada = inscripcion.cursadaIntensificacion;
  }

  if (periodo.cicloLectivoId !== cursada.cicloLectivoId) {
    throw new SolicitudInvalidaError("El período de carga es de otro ciclo lectivo que la cursada");
  }

  if (inasistencias != null && inscripcion.cursada.cantidadClases > 0 && inasistencias > inscripcion.cursada.cantidadClases) {
    throw new SolicitudInvalidaError(
      `Las inasistencias (${inasistencias}) no pueden superar la cantidad de clases dictadas (${inscripcion.cursada.cantidadClases})`,
    );
  }

  if (verificarVentana) {
    const hoy = hoyISO();
    if (hoy < periodo.fechaIni || hoy > periodo.fechaFin) {
      throw new ConflictoError(
        `El período "${periodo.descripcion}" no está abierto (del ${periodo.fechaIni} al ${periodo.fechaFin})`,
      );
    }
  }
}
