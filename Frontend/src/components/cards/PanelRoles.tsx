import { useState } from 'react';
import { rolNombreSchema } from '../../types/schemas/usuarioSchema';
import type { Rol } from '../../types/Rol';

interface PanelRolesProps {
  roles: Rol[];
  selectedRolId: string;
  onSelectRol: (id: string) => void;
  onEliminarRol: (id: string) => void;
  onCrearRol: (nombre: string) => void;
}

function PanelRoles({ roles, selectedRolId, onSelectRol, onEliminarRol, onCrearRol }: PanelRolesProps) {
  const [mostrarForm,   setMostrarForm]   = useState(false);
  const [nuevoNombre,   setNuevoNombre]   = useState('');
  const [error,         setError]         = useState('');
  const [rolAConfirmar, setRolAConfirmar] = useState<string | null>(null);

  const handleCrear = () => {
    const nombre = nuevoNombre.trim();
    const validacion = rolNombreSchema.safeParse({ nombre });
    if (!validacion.success) {
      setError(validacion.error.issues[0].message);
      return;
    }
    if (roles.some(r => r.nombre.toLowerCase() === nombre.toLowerCase())) {
      setError('Este rol ya existe.');
      return;
    }
    onCrearRol(nombre);
    setNuevoNombre('');
    setMostrarForm(false);
    setError('');
  };

  return (
    <div className="w-full md:w-1/3 p-4 flex flex-col justify-between bg-surface-container/30">
      <div className="flex flex-col gap-3">
        <h3 className="font-label text-label-md text-on-surface font-semibold">Roles Institucionales</h3>

        <div className="flex flex-col gap-2 max-h-[220px] md:max-h-[340px] overflow-y-auto pr-1 scrollbar-custom">
          {roles.map(rol => {
            const isSelected = rol.id === selectedRolId;
            return (
              <div
                key={rol.id}
                onClick={() => onSelectRol(rol.id)}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all gap-2 ${
                  isSelected
                    ? 'bg-secondary-container text-on-secondary-container border-outline-variant shadow-xs'
                    : 'bg-surface-container-high hover:bg-surface-variant text-on-surface-variant border-transparent'
                }`}
              >
                <span className="font-body text-body-sm font-semibold truncate">{rol.nombre}</span>

                {rol.nombre !== 'Administrador' && (
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); onEliminarRol(rol.id); }}
                    title={`Eliminar ${rol.nombre}`}
                    className={`cursor-pointer shrink-0 p-1 rounded-lg transition-colors duration-150 ${
                      isSelected
                        ? 'text-error hover:bg-error-container'
                        : 'text-on-surface-variant hover:bg-error-container hover:text-error'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[1.1rem] leading-none">delete</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Formulario nuevo rol */}
      <div className="mt-4 pt-4 border-t border-outline-variant">
        {!mostrarForm ? (
          <button
            onClick={() => setMostrarForm(true)}
            className="cursor-pointer w-full flex items-center justify-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200"
          >
            <span className="material-symbols-outlined text-[1.1rem] leading-none">add</span>
            Agregar Rol
          </button>
        ) : (
          <form
            onSubmit={e => { e.preventDefault(); handleCrear(); }}
            className="flex flex-col gap-2 bg-surface-container p-3 border border-outline-variant rounded-xl"
          >
            <input
              type="text"
              autoFocus
              placeholder="Ej: Secretario, Bibliotecario"
              value={nuevoNombre}
              onChange={e => { setNuevoNombre(e.target.value); setError(''); }}
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className="w-full px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container"
            />
            {error && <p className="font-body text-xs text-error">{error}</p>}
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => { setMostrarForm(false); setNuevoNombre(''); setError(''); }}
                className="cursor-pointer px-3 py-1.5 rounded-lg font-label text-label-md text-on-surface-variant hover:bg-surface-container-high transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="cursor-pointer px-3 py-1.5 rounded-lg font-label text-label-md bg-secondary-container text-on-secondary-container font-semibold hover:opacity-80 transition-opacity"
              >
                Aceptar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default PanelRoles;
