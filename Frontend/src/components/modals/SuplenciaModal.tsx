import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormSuplencia, ErroresSuplencia } from '../../types/formTypes/suplenciaFormTypes';
import type { OpcionConLabel } from '../../types/OpcionConLabel';
import { normalizarBusqueda as norm } from '../../constants/normalizarTexto';

interface SuplenciaModalProps {
  modoEdicion: boolean;
  form: FormSuplencia;
  errores: ErroresSuplencia;
  asignacionHorariaOpciones: OpcionConLabel[];
  personalSuplenteOpciones: OpcionConLabel[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function SuplenciaModal({
  modoEdicion,
  form,
  errores,
  asignacionHorariaOpciones,
  personalSuplenteOpciones,
  onClose,
  onGuardar,
  onChange,
}: SuplenciaModalProps) {
  const { mostrarToast } = useToast();
  const [asignacionOpen, setAsignacionOpen] = useState(false);
  const [suplenteOpen, setSuplenteOpen] = useState(false);
  const asignacionRef = useRef<HTMLDivElement>(null);
  const suplenteRef = useRef<HTMLDivElement>(null);

  const suplenteActual = personalSuplenteOpciones.find(o => String(o.id) === form.personalSuplenteId);
  const [suplenteQuery, setSuplenteQuery] = useState(() => suplenteActual?.label ?? '');

  const cerrarSuplenteDropdown = () => {
    setSuplenteOpen(false);
    const actual = personalSuplenteOpciones.find(o => String(o.id) === form.personalSuplenteId);
    setSuplenteQuery(actual ? actual.label : '');
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (asignacionRef.current && !asignacionRef.current.contains(e.target as Node)) setAsignacionOpen(false);
      if (suplenteRef.current && !suplenteRef.current.contains(e.target as Node)) cerrarSuplenteDropdown();
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personalSuplenteOpciones, form.personalSuplenteId]);

  const handleCancelar = () => {
    mostrarToast(modoEdicion ? TOAST.CANCELANDO_EDICION : TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarAsignacion = (valor: string) => {
    onChange({ target: { name: 'asignacionHorariaId', value: valor } } as React.ChangeEvent<HTMLInputElement>);
    setAsignacionOpen(false);
  };

  const seleccionarSuplente = (o: OpcionConLabel) => {
    onChange({ target: { name: 'personalSuplenteId', value: String(o.id) } } as React.ChangeEvent<HTMLInputElement>);
    setSuplenteQuery(o.label);
    setSuplenteOpen(false);
  };

  const asignacionActual = asignacionHorariaOpciones.find(o => String(o.id) === form.asignacionHorariaId);
  const personalSuplenteFiltrado = personalSuplenteOpciones.filter(o => norm(o.label).includes(norm(suplenteQuery)));

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface shrink-0">
            {modoEdicion ? 'Editar Suplencia' : 'Nueva Suplencia'}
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

          {/* Asignación horaria a cubrir */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label className="font-label text-label-md text-on-surface-variant">Asignación horaria a cubrir</label>
            <div ref={asignacionRef} className="relative">
              <button
                type="button"
                onClick={() => setAsignacionOpen(prev => !prev)}
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
                  errores.asignacionHorariaId ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <span style={{ color: asignacionActual ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                  {asignacionActual ? asignacionActual.label : 'Seleccioná una asignación horaria'}
                </span>
                <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${asignacionOpen ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  asignacionOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="overflow-hidden max-h-48 overflow-y-auto scrollbar-custom">
                  {asignacionHorariaOpciones.length === 0 ? (
                    <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">Esta persona no tiene asignaciones horarias</li>
                  ) : (
                    asignacionHorariaOpciones.map(o => (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => seleccionarAsignacion(String(o.id))}
                          className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                            form.asignacionHorariaId === String(o.id)
                              ? 'bg-secondary-container text-on-secondary-container font-semibold'
                              : 'text-on-surface hover:bg-surface-container-high'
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
            {errores.asignacionHorariaId && (
              <p className="font-body text-xs text-error">{errores.asignacionHorariaId}</p>
            )}
          </div>

          {/* Docente suplente — combobox con búsqueda en tiempo real, igual que en MesaExamenModal */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="personalSuplenteId" className="font-label text-label-md text-on-surface-variant">Docente suplente</label>
            <div ref={suplenteRef} className="relative">
              <input
                id="personalSuplenteId"
                type="text"
                value={suplenteQuery}
                onChange={e => { setSuplenteQuery(e.target.value); setSuplenteOpen(true); }}
                onFocus={() => setSuplenteOpen(true)}
                placeholder="Buscá por apellido o nombre"
                autoComplete="off"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full pl-3 pr-9 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                  errores.personalSuplenteId ? 'border-error' : 'border-outline-variant'
                }`}
              />
              <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${suplenteOpen ? 'rotate-180' : ''}`}>
                expand_more
              </span>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  suplenteOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="max-h-48 overflow-y-auto scrollbar-custom">
                  {personalSuplenteFiltrado.length === 0 ? (
                    <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">No se encontraron docentes</li>
                  ) : (
                    personalSuplenteFiltrado.map(o => (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => seleccionarSuplente(o)}
                          className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                            form.personalSuplenteId === String(o.id)
                              ? 'bg-secondary-container text-on-secondary-container font-semibold'
                              : 'text-on-surface hover:bg-surface-container-high'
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
            {errores.personalSuplenteId && (
              <p className="font-body text-xs text-error">{errores.personalSuplenteId}</p>
            )}
          </div>

          {/* Fecha de inicio */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fechaIni" className="font-label text-label-md text-on-surface-variant">
              Fecha de inicio
            </label>
            <input
              id="fechaIni"
              type="date"
              name="fechaIni"
              value={form.fechaIni}
              onChange={onChange}
              style={{
                color: !form.fechaIni
                  ? 'color-mix(in srgb, var(--on-surface) 38%, transparent)'
                  : 'var(--on-surface)',
                backgroundColor: 'var(--background)',
              }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.fechaIni ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.fechaIni && (
              <p className="font-body text-xs text-error">{errores.fechaIni}</p>
            )}
          </div>

          {/* Fecha de fin */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="fechaFin" className="font-label text-label-md text-on-surface-variant">
              Fecha de fin
            </label>
            <input
              id="fechaFin"
              type="date"
              name="fechaFin"
              value={form.fechaFin}
              onChange={onChange}
              style={{
                color: !form.fechaFin
                  ? 'color-mix(in srgb, var(--on-surface) 38%, transparent)'
                  : 'var(--on-surface)',
                backgroundColor: 'var(--background)',
              }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.fechaFin ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.fechaFin && (
              <p className="font-body text-xs text-error">{errores.fechaFin}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onGuardar}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            {modoEdicion ? 'Guardar cambios' : 'Agregar Suplencia'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default SuplenciaModal;
