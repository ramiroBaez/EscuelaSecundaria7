import type { Permiso } from '../types/Permiso';
import type { Rol } from '../types/Rol';

interface PanelPermisosProps {
  rol: Rol;
  permisos: Permiso[];
  onToggle: (rolId: string, permisoId: string) => void;
}

function PanelPermisos({ rol, permisos, onToggle }: PanelPermisosProps) {
  return (
    <div className="w-full md:w-2/3 p-6 flex flex-col gap-6">
      <h3 className="font-label text-label-md text-on-surface font-semibold">
        Permisos de: <span className="text-primary">{rol.nombre}</span>
      </h3>

      <div className="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto pr-1 scrollbar-custom">
        {permisos.map(permiso => {
          const tieneAcceso = rol.permisos.includes(permiso.id);
          return (
            <div
              key={permiso.id}
              onClick={() => onToggle(rol.id, permiso.id)}
              className={`p-3.5 border rounded-xl flex items-center justify-between gap-4 cursor-pointer transition-all select-none ${
                tieneAcceso
                  ? 'bg-surface-container-high border-outline-variant'
                  : 'bg-surface-container/30 border-outline-variant/40 opacity-60 hover:opacity-100'
              }`}
            >
              <div className="flex flex-col gap-1 pointer-events-none flex-1">
                <span className="font-label text-[9px] font-bold text-primary uppercase tracking-wider bg-surface-variant px-1.5 py-0.5 rounded w-fit">
                  {permiso.modulo}
                </span>
                <span className="font-body text-body-sm text-on-surface">{permiso.descripcion}</span>
              </div>
              <input
                type="checkbox"
                checked={tieneAcceso}
                readOnly
                className="pointer-events-none w-4 h-4 accent-primary shrink-0"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-3 border-t border-outline-variant">
        <p className="font-body text-body-sm text-on-surface-variant">
          Permisos activos: <strong>{rol.permisos.length}</strong> de {permisos.length}
        </p>
      </div>
    </div>
  );
}

export default PanelPermisos;
