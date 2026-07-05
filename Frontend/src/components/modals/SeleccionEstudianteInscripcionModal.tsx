import type { EstudianteListado } from '../../types/EstudianteListado';
import EstadoBadge from '../elements/EstadoBadge';

interface SeleccionEstudianteInscripcionModalProps {
  estudiantes: EstudianteListado[];
  onClose: () => void;
  onInscribir: (estudiante: EstudianteListado) => void;
}

function SeleccionEstudianteInscripcionModal({
  estudiantes,
  onClose,
  onInscribir,
}: SeleccionEstudianteInscripcionModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-3xl max-h-[90vh] flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <div>
            <h2 className="font-headline text-headline-md font-bold text-on-surface">
              Seleccionar Estudiante
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Solo se muestran los estudiantes que pueden inscribirse a esta cursada.
            </p>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto scrollbar-custom">
          {estudiantes.length === 0 ? (
            <div className="bg-surface-container rounded-xl border border-outline-variant px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
              No hay estudiantes disponibles para inscribir a esta cursada.
            </div>
          ) : (
            <>
              {/* Vista escritorio: tabla */}
              <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-surface-container border-b border-outline-variant">
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Legajo</th>
                      <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                      <th className="w-24 text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {estudiantes.map(est => (
                      <tr key={est.legajo} className="hover:bg-surface-container-high transition-colors duration-150">
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">{est.apellido}, {est.nombre}</td>
                        <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{est.legajo}</td>
                        <td className="px-4 py-3">
                          <EstadoBadge estado={est.estado} />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => onInscribir(est)}
                            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                            title="Inscribir"
                          >
                            <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>

              {/* Vista mobile/tablet: cards */}
              <div className="lg:hidden flex flex-col gap-3">
                {estudiantes.map(est => (
                  <div
                    key={est.legajo}
                    className="bg-background rounded-xl border border-outline-variant shadow-sm p-4 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div>
                      <p className="font-body text-body-sm text-on-surface font-medium">{est.apellido}, {est.nombre}</p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">Legajo {est.legajo}</p>
                      <div className="mt-1.5">
                        <EstadoBadge estado={est.estado} />
                      </div>
                    </div>
                    <button
                      onClick={() => onInscribir(est)}
                      className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 shrink-0"
                      title="Inscribir"
                    >
                      <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
}

export default SeleccionEstudianteInscripcionModal;
