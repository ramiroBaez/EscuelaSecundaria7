import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormBloqueHorario, ErroresBloqueHorario } from '../../types/formTypes/bloqueHorarioFormTypes';
import { DIAS_SEMANA_OPCIONES } from '../../constants/bloqueHorarioForm';

interface BloqueHorarioModalProps {
  modoEdicion: boolean;
  form: FormBloqueHorario;
  errores: ErroresBloqueHorario;
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function BloqueHorarioModal({
  modoEdicion,
  form,
  errores,
  onClose,
  onGuardar,
  onChange,
}: BloqueHorarioModalProps) {
  const { mostrarToast } = useToast();
  const [diaOpen, setDiaOpen] = useState(false);
  const diaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (diaRef.current && !diaRef.current.contains(e.target as Node)) setDiaOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCancelar = () => {
    mostrarToast(modoEdicion ? TOAST.CANCELANDO_EDICION : TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarDia = (valor: string) => {
    onChange({ target: { name: 'dia', value: valor } } as React.ChangeEvent<HTMLInputElement>);
    setDiaOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface shrink-0">
            {modoEdicion ? 'Editar Bloque Horario' : 'Nuevo Bloque Horario'}
          </h2>
          <button
            onClick={handleCancelar}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">

          {/* Día — dropdown estilo MateriaModal */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label className="font-label text-label-md text-on-surface-variant">Día</label>
            <div ref={diaRef} className="relative">
              <button
                type="button"
                onClick={() => setDiaOpen(prev => !prev)}
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
                  errores.dia ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <span style={{ color: form.dia ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                  {form.dia || 'Seleccioná un día'}
                </span>
                <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${diaOpen ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  diaOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="overflow-hidden">
                  {DIAS_SEMANA_OPCIONES.map(d => (
                    <li key={d}>
                      <button
                        type="button"
                        onClick={() => seleccionarDia(d)}
                        className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                          form.dia === d
                            ? 'bg-secondary-container text-on-secondary-container font-semibold'
                            : 'text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {d}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {errores.dia && (
              <p className="font-body text-xs text-error">{errores.dia}</p>
            )}
          </div>

          {/* Hora de inicio */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="horaIni" className="font-label text-label-md text-on-surface-variant">
              Hora de inicio
            </label>
            <input
              id="horaIni"
              type="time"
              name="horaIni"
              value={form.horaIni}
              onChange={onChange}
              style={{
                color: !form.horaIni
                  ? 'color-mix(in srgb, var(--on-surface) 38%, transparent)'
                  : 'var(--on-surface)',
                backgroundColor: 'var(--background)',
              }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.horaIni ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.horaIni && (
              <p className="font-body text-xs text-error">{errores.horaIni}</p>
            )}
          </div>

          {/* Hora de fin */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="horaFin" className="font-label text-label-md text-on-surface-variant">
              Hora de fin
            </label>
            <input
              id="horaFin"
              type="time"
              name="horaFin"
              value={form.horaFin}
              onChange={onChange}
              style={{
                color: !form.horaFin
                  ? 'color-mix(in srgb, var(--on-surface) 38%, transparent)'
                  : 'var(--on-surface)',
                backgroundColor: 'var(--background)',
              }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.horaFin ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.horaFin && (
              <p className="font-body text-xs text-error">{errores.horaFin}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            {modoEdicion ? 'Guardar cambios' : 'Agregar Bloque Horario'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default BloqueHorarioModal;
