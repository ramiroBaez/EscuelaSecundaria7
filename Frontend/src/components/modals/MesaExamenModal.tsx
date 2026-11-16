import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import { Combobox } from '../elements/Desplegable';
import type { FormMesaExamen, ErroresMesaExamen } from '../../types/formTypes/mesaExamenFormTypes';
import type { Materia } from '../../types/Materia';
import type { Personal } from '../../types/Personal';

interface MesaExamenModalProps {
  modoEdicion: boolean;
  form: FormMesaExamen;
  errores: ErroresMesaExamen;
  materias: Materia[];
  personal: Personal[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function MesaExamenModal({
  modoEdicion,
  form,
  errores,
  materias,
  personal,
  onClose,
  onGuardar,
  onChange,
}: MesaExamenModalProps) {
  const { enCurso: guardando, ejecutar: ejecutarGuardar } = useAccionUnica(onGuardar);
  const nombrePersonal = (p: Personal) => `${p.apellido}, ${p.nombre}`;
  const labelMateria = (m: Materia) => `${m.nombre} ${m.nivel}°`;

  const seleccionarCampo = (name: string, value: string) => {
    onChange({ target: { name, value } } as React.ChangeEvent<HTMLInputElement>);
  };

  const handleCancelar = () => {
    onClose();
  };

  useCerrarConEscape(handleCancelar);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-MesaExamenModal"
        className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl max-h-[90vh] flex flex-col cursor-auto">

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 id="titulo-MesaExamenModal" className="font-headline text-headline-md font-bold text-on-surface">
            {modoEdicion ? 'Editar Mesa de Examen' : 'Nueva Mesa de Examen'}
          </h2>
          <button
            onClick={handleCancelar}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
            aria-label="Cerrar"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto scrollbar-custom px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">

          {/* Materia — combobox con búsqueda en tiempo real, muestra el nivel de cada materia */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="materiaId" className="font-label text-label-md text-on-surface-variant">Materia</label>
            <Combobox
              id="materiaId"
              opciones={materias.map(m => ({ valor: String(m.id), etiqueta: labelMateria(m) }))}
              valor={form.materiaId}
              onChange={valor => seleccionarCampo('materiaId', valor)}
              placeholder="Buscá por nombre de la materia"
              sinOpcionesTexto="No se encontraron materias"
              error={Boolean(errores.materiaId)}
            />
            {errores.materiaId && (
              <p className="font-body text-xs text-error">{errores.materiaId}</p>
            )}
          </div>

          {/* Docente a cargo — combobox con búsqueda en tiempo real */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="personalId" className="font-label text-label-md text-on-surface-variant">Docente a cargo</label>
            <Combobox
              id="personalId"
              opciones={personal.map(p => ({ valor: String(p.id), etiqueta: nombrePersonal(p) }))}
              valor={form.personalId}
              onChange={valor => seleccionarCampo('personalId', valor)}
              placeholder="Buscá por apellido o nombre"
              sinOpcionesTexto="No se encontraron docentes"
              error={Boolean(errores.personalId)}
            />
            {errores.personalId && (
              <p className="font-body text-xs text-error">{errores.personalId}</p>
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

          {/* Hora */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="hora" className="font-label text-label-md text-on-surface-variant">
              Hora
            </label>
            <input
              id="hora"
              type="time"
              name="hora"
              value={form.hora}
              onChange={onChange}
              style={{
                color: !form.hora
                  ? 'color-mix(in srgb, var(--on-surface) 38%, transparent)'
                  : 'var(--on-surface)',
                backgroundColor: 'var(--background)',
              }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.hora ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.hora && (
              <p className="font-body text-xs text-error">{errores.hora}</p>
            )}
          </div>

          {/* Cupo */}
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="cupo" className="font-label text-label-md text-on-surface-variant">
              Cupo
            </label>
            <input
              id="cupo"
              type="text"
              name="cupo"
              value={form.cupo}
              onChange={onChange}
              placeholder="Ej: 15"
              inputMode="numeric"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.cupo ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.cupo && (
              <p className="font-body text-xs text-error">{errores.cupo}</p>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="shrink-0 flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={ejecutarGuardar}
            disabled={guardando}
            aria-busy={guardando}
            className="cursor-pointer px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            {modoEdicion ? 'Guardar cambios' : 'Agregar Mesa de Examen'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default MesaExamenModal;
