import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormInscripcionMesa, ErroresInscripcionMesa } from '../../types/formTypes/inscripcionMesaFormTypes';
import type { EstudianteListado } from '../../types/EstudianteListado';

interface InscripcionMesaModalProps {
  modoEdicion: boolean;
  form: FormInscripcionMesa;
  errores: ErroresInscripcionMesa;
  egresadosDisponibles: EstudianteListado[];
  estudianteActual?: EstudianteListado;
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onToggleAsistio: () => void;
}

function InscripcionMesaModal({
  modoEdicion,
  form,
  errores,
  egresadosDisponibles,
  estudianteActual,
  onClose,
  onGuardar,
  onChange,
  onToggleAsistio,
}: InscripcionMesaModalProps) {
  const { mostrarToast } = useToast();
  const [egresadoOpen, setEgresadoOpen] = useState(false);
  const egresadoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (egresadoRef.current && !egresadoRef.current.contains(e.target as Node)) setEgresadoOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCancelar = () => {
    mostrarToast(modoEdicion ? TOAST.CANCELANDO_EDICION : TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarEgresado = (valor: string) => {
    onChange({ target: { name: 'legajoEstudiante', value: valor } } as React.ChangeEvent<HTMLInputElement>);
    setEgresadoOpen(false);
  };

  const egresadoActual = egresadosDisponibles.find(e => String(e.legajo) === form.legajoEstudiante);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface shrink-0">
            {modoEdicion ? 'Cargar Nota' : 'Inscribir Egresado'}
          </h2>
          <button
            onClick={handleCancelar}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 flex flex-col gap-4">

          {modoEdicion ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-md text-on-surface-variant">Egresado</label>
                <p className="font-body text-body-sm text-on-surface px-3 py-2 rounded-lg bg-surface-container-high">
                  {estudianteActual ? `${estudianteActual.apellido}, ${estudianteActual.nombre}` : '—'}
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="nota" className="font-label text-label-md text-on-surface-variant">
                  Nota
                </label>
                <input
                  id="nota"
                  type="text"
                  name="nota"
                  value={form.nota}
                  onChange={onChange}
                  placeholder="Ej: 8"
                  inputMode="numeric"
                  style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                  className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                    errores.nota ? 'border-error' : 'border-outline-variant'
                  }`}
                />
                {errores.nota && (
                  <p className="font-body text-xs text-error">{errores.nota}</p>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none w-fit">
                <input
                  type="checkbox"
                  checked={form.asistio}
                  onChange={onToggleAsistio}
                  className="w-4 h-4 accent-primary cursor-pointer rounded border-outline-variant"
                />
                <span className="font-label text-label-md text-on-surface-variant">Asistió</span>
              </label>
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface-variant">Egresado</label>
              <div ref={egresadoRef} className="relative">
                <button
                  type="button"
                  onClick={() => setEgresadoOpen(prev => !prev)}
                  style={{ backgroundColor: 'var(--background)' }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
                    errores.legajoEstudiante ? 'border-error' : 'border-outline-variant'
                  }`}
                >
                  <span style={{ color: egresadoActual ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                    {egresadoActual ? `${egresadoActual.apellido}, ${egresadoActual.nombre}` : 'Seleccioná un egresado'}
                  </span>
                  <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${egresadoOpen ? 'rotate-180' : ''}`}>
                    expand_more
                  </span>
                </button>

                <div
                  className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                    egresadoOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                  }`}
                >
                  <ul className="max-h-48 overflow-y-auto scrollbar-custom">
                    {egresadosDisponibles.length === 0 ? (
                      <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">No hay egresados disponibles</li>
                    ) : (
                      egresadosDisponibles.map(e => (
                        <li key={e.legajo}>
                          <button
                            type="button"
                            onClick={() => seleccionarEgresado(String(e.legajo))}
                            className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                              form.legajoEstudiante === String(e.legajo)
                                ? 'bg-secondary-container text-on-secondary-container font-semibold'
                                : 'text-on-surface hover:bg-surface-container-high'
                            }`}
                          >
                            {e.apellido}, {e.nombre} — Legajo {e.legajo}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </div>
              {errores.legajoEstudiante && (
                <p className="font-body text-xs text-error">{errores.legajoEstudiante}</p>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            {modoEdicion ? 'Guardar nota' : 'Inscribir'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default InscripcionMesaModal;
