import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import { Combobox } from '../elements/Desplegable';
import type { FormInscripcionMesa, ErroresInscripcionMesa } from '../../types/formTypes/inscripcionMesaFormTypes';
import type { Estudiante } from '../../types/Estudiante';

interface InscripcionMesaModalProps {
  modoEdicion: boolean;
  form: FormInscripcionMesa;
  errores: ErroresInscripcionMesa;
  egresadosDisponibles: Estudiante[];
  estudianteActual?: Estudiante;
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
  const { enCurso: guardando, ejecutar: ejecutarGuardar } = useAccionUnica(onGuardar);
  const nombreEgresado = (e: Estudiante) => `${e.apellido}, ${e.nombre}`;

  const handleCancelar = () => {
    onClose();
  };

  const seleccionarEgresado = (dni: string) => {
    onChange({ target: { name: 'estudianteDni', value: dni } } as React.ChangeEvent<HTMLInputElement>);
  };

  useCerrarConEscape(handleCancelar);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-InscripcionMesaModal"
        className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl max-h-[90vh] flex flex-col cursor-auto">

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 id="titulo-InscripcionMesaModal" className="font-headline text-headline-md font-bold text-on-surface">
            {modoEdicion ? 'Cargar Nota' : 'Inscribir Egresado'}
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
        <div className="overflow-y-auto scrollbar-custom px-6 py-5 flex flex-col gap-4">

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
              <div className="flex items-center justify-between gap-3">
                <span className="font-label text-label-md text-on-surface-variant">Asistió</span>
                <label className="switch-lg">
                  <input
                    type="checkbox"
                    checked={form.asistio}
                    onChange={onToggleAsistio}
                  />
                  <span className="switch-lg-track" />
                </label>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="estudianteDni" className="font-label text-label-md text-on-surface-variant">Egresado</label>
              <Combobox
                id="estudianteDni"
                opciones={egresadosDisponibles.map(e => ({ valor: String(e.dni), etiqueta: `${nombreEgresado(e)} — DNI ${e.dni}` }))}
                valor={form.estudianteDni}
                onChange={seleccionarEgresado}
                placeholder="Buscá por apellido o nombre"
                sinOpcionesTexto="No se encontraron egresados"
                error={Boolean(errores.estudianteDni)}
              />
              {errores.estudianteDni && (
                <p className="font-body text-xs text-error">{errores.estudianteDni}</p>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="shrink-0 flex justify-end px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={ejecutarGuardar}
            disabled={guardando}
            aria-busy={guardando}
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
