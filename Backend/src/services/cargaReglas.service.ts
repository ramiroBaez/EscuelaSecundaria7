import { prisma } from "../config/prisma";
import { ConflictoError, SolicitudInvalidaError } from "../errors/app.error";
import { hoyISO } from "../utils/fechas";

type TipoCarga = "Numerica" | "Valorativa" | "Intensificacion";

/**
 * Reglas de dominio comunes a las tres cargas (numérica, valorativa e intensificación):
 *
 * - El período tiene que ser del mismo tipo que la carga.
 * - El período es del ciclo lectivo de la cursada donde se carga: la de la inscripción
 *   o, en una intensificación, la cursada donde se intensifica.
 * - Al CREAR, hoy tiene que caer dentro de las fechas del período (el período abierto).
 *   Al editar no se exige: sirve para corregir una nota con el período ya cerrado.
 */
export async function validarCarga(
  inscripcionId: number,
  periodoCargaId: number,
  tipo: TipoCarga,
  { verificarVentana }: { verificarVentana: boolean },
): Promise<void> {
  const [periodo, inscripcion] = await Promise.all([
    prisma.periodoCarga.findUnique({ where: { id: periodoCargaId } }),
    prisma.inscripcion.findUnique({
      where: { id: inscripcionId },
      include: { cursada: true, cursadaIntensificacion: true },
    }),
  ]);

  if (!periodo) {
    throw new SolicitudInvalidaError("El período de carga no existe");
  }

  if (!inscripcion) {
    throw new SolicitudInvalidaError("La inscripción no existe");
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

  if (verificarVentana) {
    const hoy = hoyISO();
    if (hoy < periodo.fechaIni || hoy > periodo.fechaFin) {
      throw new ConflictoError(
        `El período "${periodo.descripcion}" no está abierto (del ${periodo.fechaIni} al ${periodo.fechaFin})`,
      );
    }
  }
}
