import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useCicloLectivo } from '../../hooks/useCicloLectivo';
import { useApiFetch } from '../../hooks/useApiFetch';
import type { Estudiante } from '../../types/Estudiante';
import { nombreCicloLectivo } from '../../types/CicloLectivo';
import type { Boletin } from '../../types/Reportes';
import Imprimible from '../elements/Imprimible';
import BoletinDocumento from '../reportes/BoletinDocumento';
import { imprimirConTitulo } from '../../services/imprimir';

interface BoletinModalProps {
  estudiante: Pick<Estudiante, 'dni' | 'apellido' | 'nombre'>;
  onClose: () => void;
}

/** Boletín del estudiante para el ciclo lectivo en vista, con opción de impresión. */
function BoletinModal({ estudiante, onClose }: BoletinModalProps) {
  const { cicloLectivoActivoId } = useCicloLectivo();
  const { data: boletin, loading, error } = useApiFetch<Boletin>(
    `/reportes/boletin/${estudiante.dni}${cicloLectivoActivoId !== null ? `?cicloLectivoId=${cicloLectivoActivoId}` : ''}`
  );

  useCerrarConEscape(onClose);

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-BoletinModal"
        className="bg-background border border-outline-variant w-full max-w-4xl rounded-xl shadow-md cursor-auto max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <h3 id="titulo-BoletinModal" className="font-headline text-headline-md font-bold text-on-surface">
            Boletín
          </h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-8 overflow-y-auto scrollbar-custom">
          {loading && <p className="font-body text-body-sm text-on-surface-variant">Cargando…</p>}
          {error && <p className="font-body text-body-sm text-error" role="alert">{error}</p>}
          {boletin && <BoletinDocumento boletin={boletin} />}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl shrink-0">
          <button
            onClick={onClose}
            className="cursor-pointer px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high transition-colors duration-150"
          >
            Cerrar
          </button>
          <button
            onClick={() => boletin && imprimirConTitulo(
              `Boletín ${nombreCicloLectivo(boletin.cicloLectivo)} - ${boletin.estudiante.apellido} ${boletin.estudiante.nombre} - DNI ${boletin.estudiante.dni}`
            )}
            disabled={!boletin}
            className="cursor-pointer flex items-center gap-xs px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[1.25rem]">print</span>
            Imprimir
          </button>
        </div>
      </div>

      {boletin && (
        <Imprimible>
          <BoletinDocumento boletin={boletin} />
        </Imprimible>
      )}
    </div>
  );
}

export default BoletinModal;
