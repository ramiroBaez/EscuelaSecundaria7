import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormInscripcion, ErroresInscripcion } from '../../types/formTypes/inscripcionFormTypes';
import type { EstudianteListado } from '../../types/EstudianteListado';
import { TIPOS_INSCRIPCION_OPCIONES } from '../../constants/inscripcionForm';
import CampoDetalle from '../elements/CampoDetalle';
import EstadoBadge from '../elements/EstadoBadge';

interface InscripcionModalProps {
  estudiante: EstudianteListado;
  form: FormInscripcion;
  errores: ErroresInscripcion;
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function InscripcionModal({
  estudiante,
  form,
  errores,
  onClose,
  onGuardar,
  onChange,
}: InscripcionModalProps) {
  const { mostrarToast } = useToast();
  const [tipoOpen, setTipoOpen] = useState(false);
  const tipoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tipoRef.current && !tipoRef.current.contains(e.target as Node)) setTipoOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCancelar = () => {
    mostrarToast(TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarTipo = (valor: string) => {
    onChange({ target: { name: 'tipo', value: valor } } as React.ChangeEvent<HTMLInputElement>);
    setTipoOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-lg flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface">
            Nueva Inscripción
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

          {/* Datos básicos del estudiante — solo a modo informativo, para recordar a quién se está inscribiendo */}
          <div
            style={{ backgroundColor: 'var(--surface-container)' }}
            className="rounded-xl border border-outline-variant p-4 flex flex-col gap-3"
          >
            <div className="grid grid-cols-2 gap-4">
              <CampoDetalle label="Apellido" value={estudiante.apellido} />
              <CampoDetalle label="Nombre"   value={estudiante.nombre} />
              <CampoDetalle label="Legajo"   value={estudiante.legajo} />
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface-variant">Estado</span>
                <EstadoBadge estado={estudiante.estado} />
              </div>
            </div>
          </div>

          {/* Tipo de inscripción */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Tipo de inscripción</label>
            <div ref={tipoRef} className="relative">
              <button
                type="button"
                onClick={() => setTipoOpen(prev => !prev)}
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
                  errores.tipo ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <span style={{ color: form.tipo ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                  {form.tipo || 'Seleccioná un tipo'}
                </span>
                <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${tipoOpen ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  tipoOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="max-h-48 overflow-y-auto scrollbar-custom">
                  {TIPOS_INSCRIPCION_OPCIONES.map(t => (
                    <li key={t}>
                      <button
                        type="button"
                        onClick={() => seleccionarTipo(t)}
                        className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                          form.tipo === t
                            ? 'bg-secondary-container text-on-secondary-container font-semibold'
                            : 'text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {t}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {errores.tipo && (
              <p className="font-body text-xs text-error">{errores.tipo}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            Inscribir
          </button>
        </div>

      </div>
    </div>
  );
}

export default InscripcionModal;
