import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { PERMISOS } from '../../constants/permisos';
import { apiFetch, ApiError } from '../../services/api';
import ConfirmEliminar from '../modals/ConfirmEliminar';
import type { EstadoInscripcion, Inscripcion } from '../../types/Inscripcion';

interface AccionesInscripcionProps {
  inscripcion: Pick<Inscripcion, 'id' | 'estado'>;
  /** Nombre de quien se da de baja, para el texto de la confirmación. */
  descripcion: string;
  /** Sin acciones (ej. cursada de un ciclo histórico): se deshabilitan y se explica el motivo. */
  motivoDeshabilitado?: string;
  /** Tras dar de baja o reincorporar: llega la inscripción actualizada (sin relaciones). */
  onCambioEstado: (actualizada: Inscripcion) => void;
}

const CLASE_BOTON = 'cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 p-1.5 rounded-lg text-on-surface-variant transition-colors duration-150';

/**
 * Acciones de una inscripción, iguales en todas las pantallas que las muestran:
 * - Dar de baja (HU-053): pasa a Discontinuo. No aplica a inscripciones Aprobadas o Desaprobadas.
 * - Reincorporar (HU-055): Discontinuo vuelve a Regular.
 * El back recalcula la matrícula en cada caso.
 */
function AccionesInscripcion({ inscripcion, descripcion, motivoDeshabilitado, onCambioEstado }: AccionesInscripcionProps) {
  const { tienePermiso } = useAuth();
  const { mostrarToast, mostrarError } = useToast();
  const [confirmandoBaja, setConfirmandoBaja] = useState(false);

  const puedeEditar = tienePermiso(PERMISOS.INSCRIPCIONES.editar);
  const estado: EstadoInscripcion = inscripcion.estado;
  const puedeDarDeBaja = puedeEditar && (estado === 'Regular' || estado === 'Libre');
  const puedeReincorporar = puedeEditar && estado === 'Discontinuo';

  const ejecutar = async (llamada: () => Promise<void>, errorPorDefecto: string) => {
    try {
      await llamada();
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : errorPorDefecto);
    } finally {
      setConfirmandoBaja(false);
    }
  };

  const darDeBaja = () => ejecutar(async () => {
    onCambioEstado(await apiFetch<Inscripcion>(`/inscripciones/${inscripcion.id}`, { method: 'PATCH' }));
    mostrarToast('Inscripción dada de baja (Discontinuo)');
  }, 'No se pudo dar de baja la inscripción.');

  const reincorporar = () => ejecutar(async () => {
    onCambioEstado(await apiFetch<Inscripcion>(`/inscripciones/${inscripcion.id}/reincorporar`, { method: 'PATCH' }));
    mostrarToast('Inscripción reincorporada');
  }, 'No se pudo reincorporar la inscripción.');

  if (!puedeDarDeBaja && !puedeReincorporar) return null;

  return (
    <>
      {puedeDarDeBaja && (
        <button
          onClick={() => setConfirmandoBaja(true)}
          disabled={Boolean(motivoDeshabilitado)}
          title={motivoDeshabilitado ?? 'Dar de baja'}
          aria-label="Dar de baja"
          className={`${CLASE_BOTON} hover:bg-error-container hover:text-error`}
        >
          <span className="material-symbols-outlined text-[1.25rem]">person_remove</span>
        </button>
      )}
      {puedeReincorporar && (
        <button
          onClick={reincorporar}
          disabled={Boolean(motivoDeshabilitado)}
          title={motivoDeshabilitado ?? 'Reincorporar'}
          aria-label="Reincorporar"
          className={`${CLASE_BOTON} hover:bg-surface-container-high hover:text-primary`}
        >
          <span className="material-symbols-outlined text-[1.25rem]">restart_alt</span>
        </button>
      )}

      {confirmandoBaja && (
        <ConfirmEliminar
          titulo="Dar de baja la inscripción"
          mensaje={
            <>
              ¿Dar de baja a <strong>{descripcion}</strong>? La inscripción pasa a <strong>Discontinuo</strong> y se conservan
              sus calificaciones; se puede reincorporar más adelante. Si era su cursada de curso más alto, su matrícula se ajusta.
            </>
          }
          textoConfirmar="Dar de baja"
          onConfirmar={darDeBaja}
          onCancelar={() => setConfirmandoBaja(false)}
        />
      )}
    </>
  );
}

export default AccionesInscripcion;
