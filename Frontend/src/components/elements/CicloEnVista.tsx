import { nombreCicloLectivo, type CicloLectivo } from '../../types/CicloLectivo';

/**
 * Indica qué ciclo lectivo se está viendo en un reporte. Es el ciclo ACTIVO de la sesión y no se
 * cambia desde acá: se elige en Estructura institucional › Ciclos lectivos.
 */
function CicloEnVista({
  ciclo,
  soloLectura = false,
}: {
  ciclo: Pick<CicloLectivo, 'fechaIni' | 'fechaFin' | 'actual'>;
  /** Para pantallas donde un ciclo histórico no admite altas, ediciones ni bajas. */
  soloLectura?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 items-start sm:items-end">
      <span className="font-label text-label-md text-on-surface-variant">Ciclo lectivo en vista</span>
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md font-bold bg-secondary-container text-on-secondary-container">
        <span className="material-symbols-outlined text-[1.1rem]" aria-hidden="true">event</span>
        {nombreCicloLectivo(ciclo)}{ciclo.actual ? ' (actual)' : ''}
      </span>
      <span className="font-body text-xs text-on-surface-variant">
        Se cambia en Estructura institucional › Ciclos lectivos.
      </span>
      {soloLectura && (
        <span className="font-body text-xs text-on-surface-variant">
          Ciclo histórico: solo lectura.
        </span>
      )}
    </div>
  );
}

export default CicloEnVista;
