import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormMatricula, ErroresMatricula } from '../../types/formTypes/matriculaFormTypes';
import type { OpcionConLabel } from '../../types/OpcionConLabel';

interface MatriculaModalProps {
  form: FormMatricula;
  errores: ErroresMatricula;
  cursoOpciones: OpcionConLabel[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function MatriculaModal({
  form,
  errores,
  cursoOpciones,
  onClose,
  onGuardar,
  onChange,
}: MatriculaModalProps) {
  const { mostrarToast } = useToast();
  const [cursoOpen, setCursoOpen] = useState(false);
  const cursoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cursoRef.current && !cursoRef.current.contains(e.target as Node)) setCursoOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCancelar = () => {
    mostrarToast(TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarCurso = (valor: string) => {
    onChange({ target: { name: 'cursoId', value: valor } } as React.ChangeEvent<HTMLInputElement>);
    setCursoOpen(false);
  };

  const cursoActual = cursoOpciones.find(o => String(o.id) === form.cursoId);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-lg flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface">
            Matricular Estudiante
          </h2>
          <button
            onClick={handleCancelar}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 grid grid-cols-1 gap-4">

          {/* Curso */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Curso</label>
            <div ref={cursoRef} className="relative">
              <button
                type="button"
                onClick={() => setCursoOpen(prev => !prev)}
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
                  errores.cursoId ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <span style={{ color: cursoActual ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                  {cursoActual ? cursoActual.label : 'Seleccioná un curso'}
                </span>
                <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${cursoOpen ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  cursoOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="overflow-hidden max-h-48 overflow-y-auto scrollbar-custom">
                  {cursoOpciones.length === 0 ? (
                    <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">No hay cursos disponibles</li>
                  ) : (
                    cursoOpciones.map(o => (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => seleccionarCurso(String(o.id))}
                          className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                            form.cursoId === String(o.id) ? 'bg-secondary-container text-on-secondary-container font-semibold' : 'text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          {o.label}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
            {errores.cursoId && (
              <p className="font-body text-xs text-error">{errores.cursoId}</p>
            )}
          </div>

          {/* Fecha */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fecha" className="font-label text-label-md text-on-surface-variant">
              Fecha
            </label>
            <input
              id="fecha"
              type="date"
              name="fecha"
              value={form.fecha}
              onChange={onChange}
              style={{
                color: !form.fecha
                  ? 'color-mix(in srgb, var(--on-surface) 38%, transparent)'
                  : 'var(--on-surface)',
                backgroundColor: 'var(--background)',
              }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.fecha ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.fecha && (
              <p className="font-body text-xs text-error">{errores.fecha}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            Matricular
          </button>
        </div>

      </div>
    </div>
  );
}

export default MatriculaModal;
