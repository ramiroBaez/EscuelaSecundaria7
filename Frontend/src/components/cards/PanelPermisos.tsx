import { useState } from 'react';
import type { NivelPermiso, Permiso } from '../../types/Permiso';
import type { Rol } from '../../types/Rol';

interface PanelPermisosProps {
  rol: Rol;
  permisos: Permiso[];
}

const NIVELES: { nivel: NivelPermiso; etiqueta: string }[] = [
  { nivel: 'Creacion', etiqueta: 'Creación' },
  { nivel: 'Lectura', etiqueta: 'Consulta' },
  { nivel: 'Modificacion', etiqueta: 'Edición' },
  { nivel: 'Eliminacion', etiqueta: 'Eliminación' },
];

// Solo informativo: muestra qué puede hacer cada rol, sin posibilidad de editar sus permisos.
function PanelPermisos({ rol, permisos }: PanelPermisosProps) {
  const [moduloAbierto, setModuloAbierto] = useState<string | null>(null);

  const modulos = Array.from(new Set(permisos.map(p => p.modulo)));
  const permisosActivos = permisos.filter(p => rol.permisos.includes(p.id)).length;

  return (
    <div className="w-full md:w-2/3 p-6 flex flex-col gap-6">
      <h3 className="font-label text-label-md text-on-surface font-semibold">
        Qué puede hacer: <span className="text-primary">{rol.nombre}</span>
      </h3>

      <div className="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto pr-1 scrollbar-custom">
        {modulos.map(modulo => {
          const permisosDelModulo = permisos.filter(p => p.modulo === modulo);
          const activosDelModulo = permisosDelModulo.filter(p => rol.permisos.includes(p.id)).length;
          const abierto = moduloAbierto === modulo;

          return (
            <div key={modulo} className="border border-outline-variant rounded-xl overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setModuloAbierto(prev => (prev === modulo ? null : modulo))}
                className="w-full flex items-center justify-between gap-4 bg-surface-container-high p-3.5 cursor-pointer hover:opacity-90 transition-opacity"
                aria-expanded={abierto}
              >
                <span className="font-label text-body-sm text-on-surface font-medium truncate">{modulo}</span>
                <div className="flex items-center gap-2 shrink-0">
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
                </div>
              </button>

              <div className={`grid transition-all duration-200 ease-in-out ${abierto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  <ul className="divide-y divide-outline-variant border-t border-outline-variant bg-background">
                    {NIVELES.map(({ nivel, etiqueta }) => {
                      const permiso = permisosDelModulo.find(p => p.nivel === nivel);
                      if (!permiso) return null;
                      const tieneAcceso = rol.permisos.includes(permiso.id);
                      return (
                        <li key={permiso.id} className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3">
                          <span className="font-body text-body-sm text-on-surface">{etiqueta}</span>
                          <span
                            className={`material-symbols-outlined text-[1.25rem] ${
                              tieneAcceso ? 'text-primary' : 'text-on-surface-variant opacity-40'
                            }`}
                            title={tieneAcceso ? 'Puede hacerlo' : 'No puede hacerlo'}
                          >
                            {tieneAcceso ? 'check_circle' : 'remove_circle'}
                          </span>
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
