import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormCargaIntensificacion, ErroresCargaIntensificacion } from '../../types/formTypes/cargaIntensificacionFormTypes';
import { normalizarBusqueda as norm } from '../../constants/normalizarTexto';

export interface CursadaOpcion {
  id: number;
  materiaNombre: string;
  cursoNombre: string;
}

interface CargaIntensificacionModalProps {
  estudianteNombre: string;
  cursadasDisponibles: CursadaOpcion[];
  form: FormCargaIntensificacion;
  errores: ErroresCargaIntensificacion;
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function CargaIntensificacionModal({
  estudianteNombre,
  cursadasDisponibles,
  form,
  errores,
  onClose,
  onGuardar,
  onChange,
}: CargaIntensificacionModalProps) {
  const { mostrarToast } = useToast();
  const nombreCursadaOpcion = (c: CursadaOpcion) => `${c.materiaNombre} · ${c.cursoNombre}`;

  const [cursadaOpen, setCursadaOpen] = useState(false);
  const cursadaRef = useRef<HTMLDivElement>(null);

  const [cursadaQuery, setCursadaQuery] = useState(() => {
    const actual = cursadasDisponibles.find(c => String(c.id) === form.cursadaId);
    return actual ? nombreCursadaOpcion(actual) : '';
  });

  const cerrarCursadaDropdown = () => {
    setCursadaOpen(false);
    const actual = cursadasDisponibles.find(c => String(c.id) === form.cursadaId);
    setCursadaQuery(actual ? nombreCursadaOpcion(actual) : '');
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cursadaRef.current && !cursadaRef.current.contains(e.target as Node)) cerrarCursadaDropdown();
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursadasDisponibles, form.cursadaId]);

  const handleCancelar = () => {
    mostrarToast(TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarCursada = (c: CursadaOpcion) => {
    onChange({ target: { name: 'cursadaId', value: String(c.id) } } as React.ChangeEvent<HTMLInputElement>);
    setCursadaQuery(nombreCursadaOpcion(c));
    setCursadaOpen(false);
  };

  const cursadasFiltradas = cursadasDisponibles.filter(c => norm(nombreCursadaOpcion(c)).includes(norm(cursadaQuery)));

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface shrink-0">
            Cargar Calificación de Intensificación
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

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Estudiante</label>
            <p className="font-body text-body-sm text-on-surface px-3 py-2 rounded-lg bg-surface-container-high">
              {estudianteNombre}
            </p>
          </div>

          {/* Cursada en la que intensificó — puede ser distinta de la cursada de la inscripción original */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="cursadaId" className="font-label text-label-md text-on-surface-variant">
              Cursada en la que intensificó
            </label>
            <div ref={cursadaRef} className="relative">
              <input
                id="cursadaId"
                type="text"
                value={cursadaQuery}
                onChange={e => { setCursadaQuery(e.target.value); setCursadaOpen(true); }}
                onFocus={() => setCursadaOpen(true)}
                placeholder="Buscá por materia o curso"
                autoComplete="off"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full pl-3 pr-9 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                  errores.cursadaId ? 'border-error' : 'border-outline-variant'
                }`}
              />
              <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${cursadaOpen ? 'rotate-180' : ''}`}>
                expand_more
              </span>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  cursadaOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="max-h-48 overflow-y-auto scrollbar-custom">
                  {cursadasFiltradas.length === 0 ? (
                    <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">No se encontraron cursadas</li>
                  ) : (
                    cursadasFiltradas.map(c => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => seleccionarCursada(c)}
                          className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                            form.cursadaId === String(c.id)
                              ? 'bg-secondary-container text-on-secondary-container font-semibold'
                              : 'text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          {nombreCursadaOpcion(c)}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
            {errores.cursadaId && (
              <p className="font-body text-xs text-error">{errores.cursadaId}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="calificacionFinal" className="font-label text-label-md text-on-surface-variant">
              Calificación Final
            </label>
            <input
              id="calificacionFinal"
              type="text"
              name="calificacionFinal"
              value={form.calificacionFinal}
              onChange={onChange}
              placeholder="Ej: 8"
              inputMode="numeric"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.calificacionFinal ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.calificacionFinal && (
              <p className="font-body text-xs text-error">{errores.calificacionFinal}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            Guardar
          </button>
        </div>

      </div>
    </div>
  );
}

export default CargaIntensificacionModal;
