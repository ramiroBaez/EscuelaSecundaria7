import { useState, useRef, useEffect } from 'react';
import { useToast } from '../../hooks/useToast';
import { TOAST } from '../../constants/toastMessages';
import type { FormLicencia, ErroresLicencia } from '../../types/formTypes/licenciaFormTypes';
import type { OpcionConLabel } from '../../types/OpcionConLabel';
import { ESTADOS_LICENCIA_OPCIONES } from '../../constants/licenciaForm';
import { normalizarBusqueda as norm } from '../../constants/normalizarTexto';

interface LicenciaModalProps {
  modoEdicion: boolean;
  form: FormLicencia;
  errores: ErroresLicencia;
  asignacionOpciones: OpcionConLabel[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function LicenciaModal({
  modoEdicion,
  form,
  errores,
  asignacionOpciones,
  onClose,
  onGuardar,
  onChange,
}: LicenciaModalProps) {
  const { mostrarToast } = useToast();
  const [cargoOpen, setCargoOpen] = useState(false);
  const [estadoOpen, setEstadoOpen] = useState(false);
  const cargoRef = useRef<HTMLDivElement>(null);
  const estadoRef = useRef<HTMLDivElement>(null);

  const [cargoQuery, setCargoQuery] = useState(() => {
    const actual = asignacionOpciones.find(o => String(o.id) === form.asignacionHorariaId);
    return actual ? actual.label : '';
  });

  const cerrarCargoDropdown = () => {
    setCargoOpen(false);
    const actual = asignacionOpciones.find(o => String(o.id) === form.asignacionHorariaId);
    setCargoQuery(actual ? actual.label : '');
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cargoRef.current && !cargoRef.current.contains(e.target as Node)) cerrarCargoDropdown();
      if (estadoRef.current && !estadoRef.current.contains(e.target as Node)) setEstadoOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asignacionOpciones, form.asignacionHorariaId]);

  const handleCancelar = () => {
    mostrarToast(modoEdicion ? TOAST.CANCELANDO_EDICION : TOAST.CANCELANDO_CARGA);
    onClose();
  };

  const seleccionarCargo = (o: OpcionConLabel) => {
    onChange({ target: { name: 'asignacionHorariaId', value: String(o.id) } } as React.ChangeEvent<HTMLInputElement>);
    setCargoQuery(o.label);
    setCargoOpen(false);
  };

  const seleccionarEstado = (valor: string) => {
    onChange({ target: { name: 'estado', value: valor } } as React.ChangeEvent<HTMLInputElement>);
    setEstadoOpen(false);
  };

  const asignacionesFiltradas = asignacionOpciones.filter(o => norm(o.label).includes(norm(cargoQuery)));

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 className="font-headline text-headline-md font-bold text-on-surface shrink-0">
            {modoEdicion ? 'Editar Licencia' : 'Nueva Licencia'}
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

          {/* Personal / Asignación — combobox con búsqueda en tiempo real */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="asignacionHorariaId" className="font-label text-label-md text-on-surface-variant">Personal / Asignación</label>
            <div ref={cargoRef} className="relative">
              <input
                id="asignacionHorariaId"
                type="text"
                value={cargoQuery}
                onChange={e => { setCargoQuery(e.target.value); setCargoOpen(true); }}
                onFocus={() => setCargoOpen(true)}
                placeholder="Buscá por apellido, nombre o cargo"
                autoComplete="off"
                style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
                className={`w-full pl-3 pr-9 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                  errores.asignacionHorariaId ? 'border-error' : 'border-outline-variant'
                }`}
              />
              <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${cargoOpen ? 'rotate-180' : ''}`}>
                expand_more
              </span>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  cargoOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="max-h-48 overflow-y-auto scrollbar-custom">
                  {asignacionesFiltradas.length === 0 ? (
                    <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">No hay asignaciones disponibles</li>
                  ) : (
                    asignacionesFiltradas.map(o => (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => seleccionarCargo(o)}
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

          {/* Motivo */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="motivo" className="font-label text-label-md text-on-surface-variant">
              Motivo
            </label>
            <input
              id="motivo"
              type="text"
              name="motivo"
              value={form.motivo}
              onChange={onChange}
              placeholder="Ej: Licencia por enfermedad"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.motivo ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.motivo && (
              <p className="font-body text-xs text-error">{errores.motivo}</p>
            )}
          </div>

          {/* Estado — dropdown estilo MateriaModal */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Estado</label>
            <div ref={estadoRef} className="relative">
              <button
                type="button"
                onClick={() => setEstadoOpen(prev => !prev)}
                style={{ backgroundColor: 'var(--background)' }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer ${
                  errores.estado ? 'border-error' : 'border-outline-variant'
                }`}
              >
                <span style={{ color: form.estado ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
                  {form.estado || 'Seleccioná un estado'}
                </span>
                <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${estadoOpen ? 'rotate-180' : ''}`}>
                  expand_more
                </span>
              </button>

              <div
                className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
                  estadoOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
                }`}
              >
                <ul className="overflow-hidden">
                  {ESTADOS_LICENCIA_OPCIONES.map(e => (
                    <li key={e}>
                      <button
                        type="button"
                        onClick={() => seleccionarEstado(e)}
                        className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                          form.estado === e
                            ? 'bg-secondary-container text-on-secondary-container font-semibold'
                            : 'text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {e}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {errores.estado && (
              <p className="font-body text-xs text-error">{errores.estado}</p>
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
            {modoEdicion ? 'Guardar cambios' : 'Agregar Licencia'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default LicenciaModal;
