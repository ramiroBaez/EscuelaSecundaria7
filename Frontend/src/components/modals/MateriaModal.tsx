import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import Desplegable from '../elements/Desplegable';
import type { FormMateria, ErroresMateria } from '../../types/formTypes/materiaFormTypes';
import { NIVELES_OPCIONES } from '../../constants/materiaForm';

interface MateriaModalProps {
  modoEdicion: boolean;
  form: FormMateria;
  errores: ErroresMateria;
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function MateriaModal({
  modoEdicion,
  form,
  errores,
  onClose,
  onGuardar,
  onChange,
}: MateriaModalProps) {
  const { enCurso: guardando, ejecutar: ejecutarGuardar } = useAccionUnica(onGuardar);
  const handleCancelar = () => {
    onClose();
  };

  const seleccionarNivel = (valor: string) => {
    onChange({ target: { name: 'nivel', value: valor } } as React.ChangeEvent<HTMLInputElement>);
  };

  useCerrarConEscape(handleCancelar);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-MateriaModal"
        className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl max-h-[90vh] flex flex-col cursor-auto">

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 id="titulo-MateriaModal" className="font-headline text-headline-md font-bold text-on-surface">
            {modoEdicion ? 'Editar Materia' : 'Nueva Materia'}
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

          {/* Nombre */}
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="nombre" className="font-label text-label-md text-on-surface-variant">
              Nombre
            </label>
            <input
              id="nombre"
              type="text"
              name="nombre"
              value={form.nombre}
              onChange={onChange}
              placeholder="Ej: Matemática"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.nombre ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.nombre && (
              <p className="font-body text-xs text-error">{errores.nombre}</p>
            )}
          </div>

          {/* Nivel — dropdown estilo UsuarioModal */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Nivel</label>
            <Desplegable
              opciones={NIVELES_OPCIONES.map(n => ({ valor: String(n), etiqueta: `${n}° nivel` }))}
              valor={form.nivel}
              onChange={seleccionarNivel}
              placeholder="Seleccioná un nivel"
              error={Boolean(errores.nivel)}
              ariaLabel="Nivel"
            />
            {errores.nivel && (
              <p className="font-body text-xs text-error">{errores.nivel}</p>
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
            {modoEdicion ? 'Guardar cambios' : 'Agregar Materia'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default MateriaModal;
