import { useState } from 'react';
import type { NivelPermiso, Permiso } from '../../types/Permiso';
import type { Rol } from '../../types/Rol';

interface PanelPermisosProps {
  rol: Rol;
  permisos: Permiso[];
  onToggle: (rolId: string, permisoId: string) => void;
  onToggleModulo: (rolId: string, permisoIds: string[], marcar: boolean) => void;
}

const NIVELES: { nivel: NivelPermiso; etiqueta: string }[] = [
  { nivel: 'Creacion', etiqueta: 'Creación' },
  { nivel: 'Lectura', etiqueta: 'Consulta' },
  { nivel: 'Modificacion', etiqueta: 'Edición' },
  { nivel: 'Eliminacion', etiqueta: 'Eliminación' },
];

function PanelPermisos({ rol, permisos, onToggle, onToggleModulo }: PanelPermisosProps) {
  const [moduloAbierto, setModuloAbierto] = useState<string | null>(null);

  const modulos = Array.from(new Set(permisos.map(p => p.modulo)));
  const permisosActivos = permisos.filter(p => rol.permisos.includes(p.id)).length;

  return (
    <div className="w-full md:w-2/3 p-6 flex flex-col gap-6">
      <h3 className="font-label text-label-md text-on-surface font-semibold">
        Permisos de: <span className="text-primary">{rol.nombre}</span>
      </h3>

      <div className="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto pr-1 scrollbar-custom">
        {modulos.map(modulo => {
          const permisosDelModulo = permisos.filter(p => p.modulo === modulo);
          const activosDelModulo = permisosDelModulo.filter(p => rol.permisos.includes(p.id)).length;
          const todosActivos = activosDelModulo === permisosDelModulo.length;
          const abierto = moduloAbierto === modulo;

          return (
            <div key={modulo} className="border border-outline-variant rounded-xl overflow-hidden shrink-0">
              <div className="w-full flex items-center justify-between gap-4 bg-surface-container-high">
                <button
                  type="button"
                  onClick={() => setModuloAbierto(prev => (prev === modulo ? null : modulo))}
                  className="flex-1 min-w-0 p-3.5 flex items-center cursor-pointer hover:opacity-90 transition-opacity text-left"
                  aria-expanded={abierto}
                >
                  <span className="font-label text-body-sm text-on-surface font-medium truncate">{modulo}</span>
                </button>

                <label
                  className="flex items-center gap-1.5 pr-1 cursor-pointer select-none shrink-0"
                  title={`Marcar todos los permisos de ${modulo}`}
                >
                  <input
                    type="checkbox"
                    checked={todosActivos}
                    onChange={() => onToggleModulo(rol.id, permisosDelModulo.map(p => p.id), !todosActivos)}
                    className="w-4 h-4 accent-primary cursor-pointer rounded border-outline-variant"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setModuloAbierto(prev => (prev === modulo ? null : modulo))}
                  className="p-3.5 flex items-center gap-2 shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                  aria-expanded={abierto}
                >
                  <span className="font-body text-xs text-on-surface-variant">
                    {activosDelModulo}/{permisosDelModulo.length}
                  </span>
                  <span
                    className={`material-symbols-outlined text-[1.25rem] text-on-surface-variant transition-transform duration-200 ${
                      abierto ? 'rotate-180' : ''
                    }`}
                  >
                    expand_more
                  </span>
                </button>
              </div>

              <div className={`grid transition-all duration-200 ease-in-out ${abierto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  <ul className="divide-y divide-outline-variant border-t border-outline-variant bg-background">
                    {NIVELES.map(({ nivel, etiqueta }) => {
                      const permiso = permisosDelModulo.find(p => p.nivel === nivel);
                      if (!permiso) return null;
                      const tieneAcceso = rol.permisos.includes(permiso.id);
                      return (
                        <li key={permiso.id}>
                          <label className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-surface-container-high transition-colors duration-150">
                            <span className="font-body text-body-sm text-on-surface">{etiqueta}</span>
                            <input
                              type="checkbox"
                              checked={tieneAcceso}
                              onChange={() => onToggle(rol.id, permiso.id)}
                              className="w-4 h-4 accent-primary cursor-pointer rounded border-outline-variant"
                            />
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-3 border-t border-outline-variant">
        <p className="font-body text-body-sm text-on-surface-variant">
          Permisos activos: <strong>{permisosActivos}</strong> de {permisos.length}
        </p>
      </div>
    </div>
  );
}

export default PanelPermisos;
