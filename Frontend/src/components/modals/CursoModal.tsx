import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import Desplegable from '../elements/Desplegable';
import type { FormCurso, ErroresCurso } from '../../types/formTypes/cursoFormTypes';
import { NIVELES_OPCIONES, NIVELES_CON_ORIENTACION, TURNOS_OPCIONES } from '../../constants/cursoForm';

interface CursoModalProps {
  modoEdicion: boolean;
  form: FormCurso;
  errores: ErroresCurso;
  orientacionOpciones: { id: number; nombre: string }[];
  onClose: () => void;
  onGuardar: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

function CursoModal({
  modoEdicion,
  form,
  errores,
  orientacionOpciones,
  onClose,
  onGuardar,
  onChange,
}: CursoModalProps) {
  const { enCurso: guardando, ejecutar: ejecutarGuardar } = useAccionUnica(onGuardar);
  const requiereOrientacion = NIVELES_CON_ORIENTACION.includes(Number(form.nivel));

  const handleCancelar = () => {
    onClose();
  };

  const seleccionarNivel = (valor: string) => {
    onChange({ target: { name: 'nivel', value: valor } } as React.ChangeEvent<HTMLInputElement>);
  };

  const handleDivisionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valor = e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 1);
    onChange({ target: { name: 'nombre', value: valor } } as React.ChangeEvent<HTMLInputElement>);
  };

  const seleccionarTurno = (valor: string) => {
    onChange({ target: { name: 'turno', value: valor } } as React.ChangeEvent<HTMLInputElement>);
  };

  const seleccionarOrientacion = (valor: string) => {
    onChange({ target: { name: 'orientacionId', value: valor } } as React.ChangeEvent<HTMLInputElement>);
  };

  useCerrarConEscape(handleCancelar);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-CursoModal"
        className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-2xl max-h-[90vh] flex flex-col cursor-auto">

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4">
          <h2 id="titulo-CursoModal" className="font-headline text-headline-md font-bold text-on-surface">
            {modoEdicion ? 'Editar Curso' : 'Nuevo Curso'}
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
        <div className="overflow-y-auto scrollbar-custom px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4">

          {/* Nivel — dropdown estilo MateriaModal */}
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

          {/* División — una única letra, siempre en mayúscula */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="nombre" className="font-label text-label-md text-on-surface-variant">División</label>
            <input
              id="nombre"
              type="text"
              maxLength={1}
              value={form.nombre}
              onChange={handleDivisionChange}
              placeholder="Ej: L"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-3 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
                errores.nombre ? 'border-error' : 'border-outline-variant'
              }`}
            />
            {errores.nombre && (
              <p className="font-body text-xs text-error">{errores.nombre}</p>
            )}
          </div>

          {/* Turno — dropdown estilo MateriaModal */}
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface-variant">Turno</label>
            <Desplegable
              opciones={TURNOS_OPCIONES.map(t => ({ valor: t.value, etiqueta: t.label }))}
              valor={form.turno}
              onChange={seleccionarTurno}
              placeholder="Seleccioná un turno"
              error={Boolean(errores.turno)}
              ariaLabel="Turno"
            />
            {errores.turno && (
              <p className="font-body text-xs text-error">{errores.turno}</p>
            )}
          </div>

          {/* Orientación — solo aplica a cursos de 4to, 5to y 6to año */}
          {requiereOrientacion && (
            <div className="flex flex-col gap-1.5">
              <label className="font-label text-label-md text-on-surface-variant">Orientación</label>
              <Desplegable
                opciones={orientacionOpciones.map(e => ({ valor: String(e.id), etiqueta: e.nombre }))}
                valor={form.orientacionId}
                onChange={seleccionarOrientacion}
                placeholder="Seleccioná una orientación"
                error={Boolean(errores.orientacionId)}
                ariaLabel="Orientación"
              />
              {errores.orientacionId && (
                <p className="font-body text-xs text-error">{errores.orientacionId}</p>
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
            {modoEdicion ? 'Guardar cambios' : 'Agregar Curso'}
          </button>
        </div>

      </div>
    </div>
  );
}

export default CursoModal;
